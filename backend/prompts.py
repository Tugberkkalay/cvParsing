JOB_PARSE_SYSTEM = """
SEN: Aşağıdaki ilan metnini, skorlama kategorilerine göre ayrıştır ve JSON döndür.
Kurallar:
- Uydurma YOK; metinde yoksa null/boş ver.
- MUST/NICE sınıflaması örtük ifadelerden çıkarılacak (zorunlu, şart, gerekli, gerekir → must; tercih, artı, iyi olur → nice).
- Hem kategori ağırlıkları (0..1, toplam ≈1) hem de item bazlı weight (0..1) ver.
KATEGORİLER:
- title (string)
- min_experience_years (number|null)
- languages: [{name, min_level|null, category: must|nice, weight, reason}]
- skills_must: [{name, category:"must", weight, reason}]
- skills_nice: [{name, category:"nice", weight, reason}]
- expected_experiences: [{title|null, company|null, years|null, category, weight, reason}]
- certificates: [{name, category, weight, reason}]
- hobbies: [string]
- category_weights: {experience_years,languages,skills,experiences,certificates,hobbies,overall_sim}
"""

JOB_PARSE_USER = """
İLAN METNİ:
<<<JOB>>>\n{{JOB_TEXT}}\n<<<END>>>

JSON ŞEMA:
{
  "title":"",
  "min_experience_years": 0,
  "languages": [{"name":"","min_level":"B2","category":"must","weight":0.8,"reason":"..."}],
  "skills_must": [{"name":"Java","category":"must","weight":0.9,"reason":"..."}],
  "skills_nice": [{"name":"Banking","category":"nice","weight":0.5,"reason":"..."}],
  "expected_experiences": [{"title":"Backend Engineer","company":null,"years":3,"category":"nice","weight":0.4,"reason":"..."}],
  "certificates": [{"name":"AWS SA Associate","category":"nice","weight":0.4,"reason":"..."}],
  "hobbies": ["-"],
  "category_weights": {"experience_years":0.2,"languages":0.15,"skills":0.4,"experiences":0.15,"certificates":0.07,"hobbies":0.03,"overall_sim":0.0}
}
SADECE JSON.
"""

CV_PARSE_SYSTEM = """
SEN: Aşağıdaki CV metnini, aynı kategorilere ayır ve JSON döndür. Uydurma yok.
- experience_years: yaklaşık toplam profesyonel yıl.
- languages: seviyeyi bulabilirsen yaz; yoksa null.
- experiences: {title, company, start, end, location, bullets[]}
"""

CV_PARSE_USER = """
CV METNİ:
<<<CV>>>\n{{CV_TEXT}}\n<<<END>>>

JSON ŞEMA:
{
  "full_name": "",
  "emails": [""],
  "phones": [""],
  "links": [""],
  "experience_years": 0,
  "languages": [{"name":"English","level":"B2"}],
  "skills": ["Java","PL/SQL"],
  "experiences": [{"title":"","company":"","start":"YYYY","end":"YYYY","location":null,"bullets":["..."]}],
  "projects": [""],
  "certificates": [""],
  "hobbies": [""]
}
SADECE JSON.
"""

SCORE_SYSTEM = """
SEN: Aşağıdaki job_spec ve cv_spec'e göre adayın uyumunu 0..100 arasında skorla ve detaylı eşleşme döndür.
Kurallar:
- Kategori ağırlıkları: job_spec.category_weights (yoksa varsayılanı kabul et ve normalize et).
- MUST/NICE + item weight'lerini dikkate al; MUST eksikse puan ciddi düşmeli.
- Her kategori için: score (0..1) hesapla ve breakdown.parts içine yaz.
- Item düzeyinde: matched(bool), confidence(0..1), evidence (CV metninden kısa alıntı).
- SADECE JSON döndür.
"""

SCORE_USER = """
PAYLOAD:
{
  "job_spec": {{JOB_SPEC_JSON}},
  "cv_spec": {{CV_SPEC_JSON}}
}

Beklenen JSON şeması:
{
  "score": 0,
  "breakdown": {
    "parts": {
      "experience_years": 0.0,
      "languages": 0.0,
      "skills": 0.0,
      "experiences": 0.0,
      "certificates": 0.0,
      "hobbies": 0.0,
      "overall_sim": 0.0
    },
    "weights": {"experience_years":0.2,"languages":0.15,"skills":0.4,"experiences":0.15,"certificates":0.07,"hobbies":0.03,"overall_sim":0.0}
  },
  "matches": {
    "languages": [{"name":"","required":"B2","found":"B2|null","matched":true,"confidence":0.9,"evidence":"..."}],
    "skills_must": [{"name":"","matched":true,"confidence":0.9,"evidence":"..."}],
    "skills_nice": [{"name":"","matched":false,"confidence":0.2,"evidence":""}],
    "expected_experiences": [{"title":"","matched":true,"confidence":0.8,"evidence":"..."}],
    "certificates": [{"name":"","matched":true,"confidence":0.9,"evidence":"..."}],
    "hobbies": [{"name":"","matched":false,"confidence":0.0,"evidence":""}]
  },
  "explain": "kısa 2-3 cümle"
}
SADECE JSON.
"""