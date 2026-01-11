"""OpenRouter API client for model execution."""
import httpx
import time
import logging
from typing import Dict, Any, Optional, List

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class OpenRouterService:
    """Service for interacting with OpenRouter API."""
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.openrouter_api_key
        self.base_url = settings.openrouter_base_url
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "https://aexl-mol.app",
            "X-Title": "AEXL Model Orchestration Layer",
        }
    
    async def generate(
        self,
        model: str,
        messages: List[Dict[str, str]],
        max_tokens: int = 2048,
        temperature: float = 0.7,
        **kwargs
    ) -> Dict[str, Any]:
        """Generate a completion from a model.
        
        Returns:
            Dict with response, usage info, and timing
        """
        start_time = time.time()
        
        payload = {
            "model": model,
            "messages": messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
            **kwargs
        }
        
        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=self.headers,
                    json=payload
                )
                response.raise_for_status()
                data = response.json()
                
                latency_ms = (time.time() - start_time) * 1000
                
                # Extract usage info
                usage = data.get("usage", {})
                input_tokens = usage.get("prompt_tokens", 0)
                output_tokens = usage.get("completion_tokens", 0)
                total_tokens = usage.get("total_tokens", input_tokens + output_tokens)
                
                # Extract response text
                choices = data.get("choices", [])
                response_text = ""
                if choices:
                    response_text = choices[0].get("message", {}).get("content", "")
                
                return {
                    "response": response_text,
                    "model": model,
                    "latency_ms": latency_ms,
                    "input_tokens": input_tokens,
                    "output_tokens": output_tokens,
                    "total_tokens": total_tokens,
                    "raw_response": data,
                    "error": None,
                }
                
            except httpx.HTTPStatusError as e:
                latency_ms = (time.time() - start_time) * 1000
                error_msg = f"HTTP error {e.response.status_code}: {e.response.text}"
                logger.error(f"OpenRouter API error for {model}: {error_msg}")
                return {
                    "response": None,
                    "model": model,
                    "latency_ms": latency_ms,
                    "input_tokens": 0,
                    "output_tokens": 0,
                    "total_tokens": 0,
                    "raw_response": None,
                    "error": error_msg,
                }
            except Exception as e:
                latency_ms = (time.time() - start_time) * 1000
                error_msg = str(e)
                logger.error(f"OpenRouter API exception for {model}: {error_msg}")
                return {
                    "response": None,
                    "model": model,
                    "latency_ms": latency_ms,
                    "input_tokens": 0,
                    "output_tokens": 0,
                    "total_tokens": 0,
                    "raw_response": None,
                    "error": error_msg,
                }
    
    async def list_models(self) -> List[Dict[str, Any]]:
        """List available models from OpenRouter."""
        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                response = await client.get(
                    f"{self.base_url}/models",
                    headers=self.headers
                )
                response.raise_for_status()
                data = response.json()
                return data.get("data", [])
            except Exception as e:
                logger.error(f"Failed to list models: {e}")
                return []
    
    def estimate_cost(
        self,
        model: str,
        input_tokens: int,
        output_tokens: int,
        pricing: Optional[Dict[str, float]] = None
    ) -> float:
        """Estimate cost for a generation.
        
        Args:
            model: Model ID
            input_tokens: Number of input tokens
            output_tokens: Number of output tokens
            pricing: Optional dict with 'input' and 'output' per 1M tokens
            
        Returns:
            Estimated cost in USD
        """
        # Default pricing (can be overridden)
        default_pricing = {
            "anthropic/claude-sonnet-4.5": {"input": 3.0, "output": 15.0},
            "xiaomi/mimo-v2-flash": {"input": 0.0, "output": 0.0},
            "deepseek/deepseek-r1:free": {"input": 0.0, "output": 0.0},
        }
        
        if pricing:
            input_cost = (input_tokens / 1_000_000) * pricing.get("input", 0)
            output_cost = (output_tokens / 1_000_000) * pricing.get("output", 0)
        elif model in default_pricing:
            p = default_pricing[model]
            input_cost = (input_tokens / 1_000_000) * p["input"]
            output_cost = (output_tokens / 1_000_000) * p["output"]
        else:
            # Default assumption for unknown models
            input_cost = (input_tokens / 1_000_000) * 1.0
            output_cost = (output_tokens / 1_000_000) * 2.0
        
        return input_cost + output_cost
