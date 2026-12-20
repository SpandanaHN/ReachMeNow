from typing import List
import requests
from config import NVIDIA_API_KEY, NVIDIA_EMBEDDINGS_URL, NVIDIA_EMBEDDING_MODEL


class NvidiaEmbeddings:
    """NVIDIA Embeddings API wrapper for generating embeddings"""

    def __init__(self):
        self.api_key = NVIDIA_API_KEY
        self.url = NVIDIA_EMBEDDINGS_URL
        self.model = NVIDIA_EMBEDDING_MODEL

        if not self.api_key:
            raise ValueError("NVIDIA_API_KEY not set in environment")

    def _post(self, payload: dict) -> dict:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        response = requests.post(self.url, headers=headers, json=payload)
        if response.status_code != 200:
            print(f"NVIDIA API Error: {response.status_code}")
            print(f"Response: {response.text}")
        response.raise_for_status()
        return response.json()

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for a list of documents (asymmetric: input_type=passage)."""
        result = self._post({
            "model": self.model,
            "input": texts,
            "encoding_format": "float",
            "input_type": "passage",
        })
        return [item["embedding"] for item in result["data"]]

    def embed_query(self, text: str) -> List[float]:
        """Generate embedding for a single query (asymmetric: input_type=query)."""
        result = self._post({
            "model": self.model,
            "input": [text],
            "encoding_format": "float",
            "input_type": "query",
        })
        return result["data"][0]["embedding"]
