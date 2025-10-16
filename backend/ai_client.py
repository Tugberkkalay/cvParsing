import os, json, time, traceback
from typing import Dict, Any, Optional
from openai import OpenAI

os.environ["OPENAI_API_KEY"] ="OPENAI_API_KEY=sk-***************"


class AIClient:
    def __init__(self, model: str = None, temperature: float = 0.0):
        key = os.getenv("OPENAI_API_KEY")
        if not key:
            raise RuntimeError("OPENAI_API_KEY environment variable is not set.")
        base = os.getenv("OPENAI_BASE_URL")  # özel proxy/gateway kullanıyorsanız
        self.client = OpenAI(api_key=key, base_url=base if base else None)
        self.model = model or os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        self.temperature = temperature

    def complete_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        """
        JSON dönen bir chat completion çağrısı yapar.
        Başarısız olursa {} döndürür.
        """
        last_err: Optional[Exception] = None
        for _ in range(2):
            try:
                resp = self.client.chat.completions.create(
                    model=self.model,
                    temperature=self.temperature,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    response_format={"type": "json_object"},
                )
                txt = resp.choices[0].message.content or "{}"
                return json.loads(txt)
            except Exception as e:
                last_err = e
                traceback.print_exc()
                time.sleep(0.6)
        print(f"[LLM ERROR] {type(last_err).__name__}: {last_err}")
        return {}