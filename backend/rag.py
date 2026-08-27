import faiss
import numpy as np

from pypdf import PdfReader
from sentence_transformers import SentenceTransformer


class RAGSystem:

    def __init__(self):

        print("Loading embedding model...")

        self.model = SentenceTransformer(
            "all-MiniLM-L6-v2"
        )

        self.index = None

        self.chunks = []

    # ==========================================
    # Extract PDF text
    # ==========================================

    def extract_text(self, pdf_path):

        reader = PdfReader(pdf_path)

        pages = []

        for page_number, page in enumerate(
            reader.pages,
            start=1
        ):

            page_text = page.extract_text()

            if page_text and page_text.strip():

                pages.append({
                    "page": page_number,
                    "text": page_text.strip()
                })

        return pages

    # ==========================================
    # Clean text
    # ==========================================

    def clean_text(self, text):

        # Remove excessive whitespace

        text = " ".join(
            text.split()
        )

        return text.strip()

    # ==========================================
    # Create meaningful chunks
    # ==========================================

    def create_chunks(
        self,
        pages,
        chunk_size=150,
        overlap=40
    ):

        chunks = []

        for page in pages:

            page_number = page["page"]

            text = self.clean_text(
                page["text"]
            )

            if not text:
                continue

            words = text.split()

            start = 0

            while start < len(words):

                end = min(
                    start + chunk_size,
                    len(words)
                )

                chunk_text = " ".join(
                    words[start:end]
                )

                if chunk_text.strip():

                    chunks.append({

                        "text": chunk_text,

                        "page": page_number

                    })

                if end >= len(words):
                    break

                start += (
                    chunk_size - overlap
                )

        return chunks

    # ==========================================
    # Build FAISS index
    # ==========================================

    def build_index(self, chunks):

        if not chunks:

            raise ValueError(
                "No usable text chunks were created."
            )

        self.chunks = chunks

        texts = [
            chunk["text"]
            for chunk in chunks
        ]

        embeddings = self.model.encode(
            texts,
            convert_to_numpy=True,
            show_progress_bar=False
        )

        embeddings = embeddings.astype(
            "float32"
        )

        # Normalize vectors so inner product
        # behaves like cosine similarity.

        faiss.normalize_L2(
            embeddings
        )

        dimension = embeddings.shape[1]

        self.index = faiss.IndexFlatIP(
            dimension
        )

        self.index.add(
            embeddings
        )

        print(
            f"FAISS index created with "
            f"{len(chunks)} chunks"
        )

    # ==========================================
    # Process uploaded PDF
    # ==========================================

    def process_pdf(self, pdf_path):

        pages = self.extract_text(
            pdf_path
        )

        if not pages:

            raise ValueError(
                "Could not extract text from PDF."
            )

        chunks = self.create_chunks(
            pages
        )

        if not chunks:

            raise ValueError(
                "Could not create text chunks."
            )

        self.build_index(
            chunks
        )

        return len(chunks)

    # ==========================================
    # Semantic search
    # ==========================================

    def search(
        self,
        query,
        top_k=5
    ):

        if self.index is None:

            raise ValueError(
                "No document has been uploaded yet."
            )

        query_embedding = self.model.encode(
            [query],
            convert_to_numpy=True,
            show_progress_bar=False
        )

        query_embedding = query_embedding.astype(
            "float32"
        )

        faiss.normalize_L2(
            query_embedding
        )

        # Don't ask FAISS for more results
        # than actually exist.

        k = min(
            top_k,
            len(self.chunks)
        )

        scores, indices = self.index.search(
            query_embedding,
            k
        )

        results = []

        for score, chunk_index in zip(
            scores[0],
            indices[0]
        ):

            if chunk_index == -1:
                continue

            chunk = self.chunks[
                chunk_index
            ]

            results.append({

                "text": chunk["text"],

                "score": float(score),

                "page": chunk["page"]

            })

        return results

    # ==========================================
    # Get context for LLM
    # ==========================================

    def get_context(
        self,
        query,
        top_k=5
    ):

        results = self.search(
            query,
            top_k=top_k
        )

        context_parts = []

        for i, result in enumerate(
            results,
            start=1
        ):

            context_parts.append(
                f"""
SOURCE {i}
Page: {result["page"]}
Similarity Score: {result["score"]:.3f}

{result["text"]}
""".strip()
            )

        return "\n\n".join(
            context_parts
        ), results