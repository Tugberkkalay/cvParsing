# utils-like helper (dosyanın uygun yerine ekleyin)
import json
from dataclasses import is_dataclass, asdict

def to_plain(obj):
    """pydantic / dataclass / dict / arbitrary obj -> plain dict"""
    if obj is None:
        return None
    if isinstance(obj, dict):
        return obj
    # pydantic
    if hasattr(obj, "model_dump"):
        try:
            return obj.model_dump()  # pydantic v2
        except Exception:
            pass
    if hasattr(obj, "dict"):
        try:
            return obj.dict()  # pydantic v1
        except Exception:
            pass
    # dataclass
    if is_dataclass(obj):
        return asdict(obj)
    # son çare: jsonable hale getir
    try:
        return json.loads(json.dumps(obj, default=lambda o: getattr(o, "__dict__", str(o))))
    except Exception:
        return {"_repr": str(obj)}
