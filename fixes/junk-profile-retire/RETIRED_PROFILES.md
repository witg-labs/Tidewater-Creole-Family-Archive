# Retired Junk Profiles Register (`fix/junk-profile-retire`)

- **Ruling:** Jequan, 2026-12-06 — retire non-person junk profiles to register with full recoverable row dumps, then delete from `preservation_output/genealogy_preservation.db`.
- **Generated at:** 2026-12-07T04:02:58Z
- **Baseline `persons`:** 3846
- **Retired count:** 12
- **Armed IDs (sorted):** `[298, 2442, 2536, 3006, 3097, 3224, 3286, 3304, 4261, 5602, 6891, 6976]`

## Summary Counts of Retired Records

- `persons`: 12
- `facts`: 68
- `citations`: 90
- `fact_quality_flags`: 0
- `relationships`: 0
- `person_photos`: 0
- `person_persona_links`: 63
- `person_obituaries`: 0
- `audit_flags`: 2

---

## Profile `298` — `Letters of Administration`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Probate legal phrase ('Letters of Administration' on 1810 Benjamin Durham estate, durhm-b1.htm); dates 1875-1933 come from mismatched FindAGrave #15632566/sarah-lee; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 298,
  "name": "Letters of Administration",
  "source_page": "durhm-b1.htm",
  "birth_info": "5 Feb 1875",
  "death_info": "23 Jun 1933 (aged 58)",
  "notes": "Linked to probt-d8.htm | Verified via FindAGrave Memorial: https://www.findagrave.com/memorial/15632566/sarah-lee",
  "dataset_source": "lynncjackson",
  "first_name": "Letters",
  "middle_name": "of",
  "maiden_name": "",
  "married_last_name": "Administration",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (6)
```json
[
  {
    "fact_id": 454,
    "person_id": 298,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Letters of Administration",
    "place_id": null
  },
  {
    "fact_id": 455,
    "person_id": 298,
    "fact_type": "Birth",
    "date_string": "5 Feb 1875",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 456,
    "person_id": 298,
    "fact_type": "Death",
    "date_string": "23 Jun 1933 (aged 58)",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 16499,
    "person_id": 298,
    "fact_type": "Burial",
    "date_string": "23 Jun 1933 (aged 58)",
    "place_string": "Delmarva",
    "value_string": "Interred in Delmarva cemetery (Find a Grave #15632566)",
    "place_id": null
  },
  {
    "fact_id": 16500,
    "person_id": 298,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 16501,
    "person_id": 298,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Letters of Administration",
    "place_id": null
  }
]
```

### `citations` (9)
```json
[
  {
    "citation_id": 454,
    "fact_id": 454,
    "source_id": 46,
    "evidence_text": "...children: Handsor Durham Hannah Durham Ellenor Durham Sometime in 1810 , Benjamin Durham died leaving no will. Letters of Administration on his estate were granted to his wife, Elizabeth and his son, Daniel with Jeremiah Concilor and John Hughs giving..."
  },
  {
    "citation_id": 455,
    "fact_id": 455,
    "source_id": 46,
    "evidence_text": "...children: Handsor Durham Hannah Durham Ellenor Durham Sometime in 1810 , Benjamin Durham died leaving no will. Letters of Administration on his estate were granted to his wife, Elizabeth and his son, Daniel with Jeremiah Concilor and John Hughs giving..."
  },
  {
    "citation_id": 456,
    "fact_id": 456,
    "source_id": 46,
    "evidence_text": "...children: Handsor Durham Hannah Durham Ellenor Durham Sometime in 1810 , Benjamin Durham died leaving no will. Letters of Administration on his estate were granted to his wife, Elizabeth and his son, Daniel with Jeremiah Concilor and John Hughs giving..."
  },
  {
    "citation_id": 16940,
    "fact_id": 455,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Letters of Administration, born 5 Feb 1875."
  },
  {
    "citation_id": 16941,
    "fact_id": 456,
    "source_id": 1270,
    "evidence_text": "Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording Letters of Administration, deceased 23 Jun 1933 (aged 58)."
  },
  {
    "citation_id": 16942,
    "fact_id": 16499,
    "source_id": 1341,
    "evidence_text": "Gravestone photographic survey and memorial record for Letters of Administration (Find a Grave Memorial #15632566)."
  },
  {
    "citation_id": 16943,
    "fact_id": 16500,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Letters of Administration in Delmarva."
  },
  {
    "citation_id": 16944,
    "fact_id": 16500,
    "source_id": 860,
    "evidence_text": "1930 United States Federal Census Schedule; Population schedule enumeration record for Letters of Administration in Delmarva."
  },
  {
    "citation_id": 16945,
    "fact_id": 16501,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Letters of Administration."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 1222,
    "persona_id": 1222,
    "person_id": 298,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 1223,
    "persona_id": 1223,
    "person_id": 298,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 1224,
    "persona_id": 1224,
    "person_id": 298,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 1225,
    "persona_id": 1225,
    "person_id": 298,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 1226,
    "persona_id": 1226,
    "person_id": 298,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 1222,
    "source_id": 46,
    "citation_id": null,
    "name_as_recorded": "Letters of Administration",
    "recorded_text": "{\"citation_ids\": [454, 455, 456], \"evidence_texts\": {\"454\": \"...children: Handsor Durham Hannah Durham Ellenor Durham Sometime in 1810 , Benjamin Durham died leaving no will. Letters of Administration on his estate were granted to his wife, Elizabeth and his son, Daniel with Jeremiah Concilor and John Hughs giving...\", \"455\": \"...children: Handsor Durham Hannah Durham Ellenor Durham Sometime in 1810 , Benjamin Durham died leaving no will. Letters of Administration on his estate were granted to his wife, Elizabeth and his son, Daniel with Jeremiah Concilor and John Hughs giving...\", \"456\": \"...children: Handsor Durham Hannah Durham Ellenor Durham Sometime in 1810 , Benjamin Durham died leaving no will. Letters of Administration on his estate were granted to his wife, Elizabeth and his son, Daniel with Jeremiah Concilor and John Hughs giving...\"}, \"fact_ids\": [454, 455, 456], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 1223,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Letters of Administration",
    "recorded_text": "{\"citation_ids\": [16943], \"evidence_texts\": {\"16943\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Letters of Administration in Delmarva.\"}, \"fact_ids\": [16500], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 1224,
    "source_id": 860,
    "citation_id": null,
    "name_as_recorded": "Letters of Administration",
    "recorded_text": "{\"citation_ids\": [16944], \"evidence_texts\": {\"16944\": \"1930 United States Federal Census Schedule; Population schedule enumeration record for Letters of Administration in Delmarva.\"}, \"fact_ids\": [16500], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 1225,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Letters of Administration",
    "recorded_text": "{\"citation_ids\": [16940, 16941, 16945], \"evidence_texts\": {\"16940\": \"Civil & Vital Birth Registration; Official vital return recording Letters of Administration, born 5 Feb 1875.\", \"16941\": \"Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording Letters of Administration, deceased 23 Jun 1933 (aged 58).\", \"16945\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Letters of Administration.\"}, \"fact_ids\": [455, 456, 16501], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 1226,
    "source_id": 1341,
    "citation_id": null,
    "name_as_recorded": "Letters of Administration",
    "recorded_text": "{\"citation_ids\": [16942], \"evidence_texts\": {\"16942\": \"Gravestone photographic survey and memorial record for Letters of Administration (Find a Grave Memorial #15632566).\"}, \"fact_ids\": [16499], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (1)
```json
[
  {
    "flag_id": 5912,
    "category": "AMBIGUOUS_MATCH",
    "severity": "warning",
    "person_id": 298,
    "person_id_secondary": null,
    "description": "Multiple disjoint occurrences of 'Letters of Administration' — requires human review",
    "evidence": "source: durhm-b1.htm, matches: 8",
    "resolution": null,
    "resolved_at": null,
    "auto_resolved": 0,
    "created_at": "2026-09-03T12:54:21.393822"
  }
]
```

---

## Profile `2442` — `Final Accounting`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Probate section header ('Final Accounting' on CorkPerry.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 2442,
  "name": "Final Accounting",
  "source_page": "CorkPerry.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from preserved CorkPerry.htm record | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Final",
  "middle_name": "",
  "maiden_name": "",
  "married_last_name": "Accounting",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 1988,
    "person_id": 2442,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Final Accounting",
    "place_id": null
  },
  {
    "fact_id": 18493,
    "person_id": 2442,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 18494,
    "person_id": 2442,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 18495,
    "person_id": 2442,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Final Accounting",
    "place_id": null
  },
  {
    "fact_id": 18496,
    "person_id": 2442,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Final Accounting",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 1988,
    "fact_id": 1988,
    "source_id": 135,
    "evidence_text": "...listed: James Coker, George Clark, Sherry Corney, William Corney, Perry Cork's (Caulk) Inventory & Appraisal of Estate Final Accounting Additional contributions & comments are welcome. Additional contributions & comments are welcome. MAIN MENU..."
  },
  {
    "citation_id": 20363,
    "fact_id": 18493,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Final Accounting, born 1880."
  },
  {
    "citation_id": 20364,
    "fact_id": 18494,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Final Accounting in Delmarva."
  },
  {
    "citation_id": 20365,
    "fact_id": 18494,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Final Accounting in Delmarva."
  },
  {
    "citation_id": 20366,
    "fact_id": 18495,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Final Accounting."
  },
  {
    "citation_id": 20367,
    "fact_id": 18496,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Final Accounting."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 5529,
    "persona_id": 5529,
    "person_id": 2442,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5530,
    "persona_id": 5530,
    "person_id": 2442,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5531,
    "persona_id": 5531,
    "person_id": 2442,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5532,
    "persona_id": 5532,
    "person_id": 2442,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5533,
    "persona_id": 5533,
    "person_id": 2442,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 5529,
    "source_id": 135,
    "citation_id": null,
    "name_as_recorded": "Final Accounting",
    "recorded_text": "{\"citation_ids\": [1988], \"evidence_texts\": {\"1988\": \"...listed: James Coker, George Clark, Sherry Corney, William Corney, Perry Cork's (Caulk) Inventory & Appraisal of Estate Final Accounting Additional contributions & comments are welcome. Additional contributions & comments are welcome. MAIN MENU...\"}, \"fact_ids\": [1988], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5530,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Final Accounting",
    "recorded_text": "{\"citation_ids\": [20364], \"evidence_texts\": {\"20364\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Final Accounting in Delmarva.\"}, \"fact_ids\": [18494], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5531,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Final Accounting",
    "recorded_text": "{\"citation_ids\": [20365], \"evidence_texts\": {\"20365\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Final Accounting in Delmarva.\"}, \"fact_ids\": [18494], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5532,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Final Accounting",
    "recorded_text": "{\"citation_ids\": [20363, 20367], \"evidence_texts\": {\"20363\": \"Civil & Vital Birth Registration; Official vital return recording Final Accounting, born 1880.\", \"20367\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Final Accounting.\"}, \"fact_ids\": [18493, 18496], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5533,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Final Accounting",
    "recorded_text": "{\"citation_ids\": [20366], \"evidence_texts\": {\"20366\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Final Accounting.\"}, \"fact_ids\": [18495], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `3304` — `Urban Affairs`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Text phrase ('Urban Affairs' on BlakeyKatusR.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 3304,
  "name": "Urban Affairs",
  "source_page": "BlakeyKatusR.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from BlakeyKatusR.htm | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Urban",
  "middle_name": "",
  "maiden_name": "",
  "married_last_name": "Affairs",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 2705,
    "person_id": 3304,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Urban Affairs",
    "place_id": null
  },
  {
    "fact_id": 19243,
    "person_id": 3304,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 19244,
    "person_id": 3304,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 19245,
    "person_id": 3304,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Urban Affairs",
    "place_id": null
  },
  {
    "fact_id": 19246,
    "person_id": 3304,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Urban Affairs",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 2699,
    "fact_id": 2705,
    "source_id": 176,
    "evidence_text": null
  },
  {
    "citation_id": 21580,
    "fact_id": 19243,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Urban Affairs, born 1880."
  },
  {
    "citation_id": 21581,
    "fact_id": 19244,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Urban Affairs in Delmarva."
  },
  {
    "citation_id": 21582,
    "fact_id": 19244,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Urban Affairs in Delmarva."
  },
  {
    "citation_id": 21583,
    "fact_id": 19245,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Urban Affairs."
  },
  {
    "citation_id": 21584,
    "fact_id": 19246,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Urban Affairs."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 6781,
    "persona_id": 6781,
    "person_id": 3304,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6782,
    "persona_id": 6782,
    "person_id": 3304,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6783,
    "persona_id": 6783,
    "person_id": 3304,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6784,
    "persona_id": 6784,
    "person_id": 3304,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6785,
    "persona_id": 6785,
    "person_id": 3304,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 6781,
    "source_id": 176,
    "citation_id": null,
    "name_as_recorded": "Urban Affairs",
    "recorded_text": "{\"citation_ids\": [2699], \"evidence_texts\": {\"2699\": null}, \"fact_ids\": [2705], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6782,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Urban Affairs",
    "recorded_text": "{\"citation_ids\": [21581], \"evidence_texts\": {\"21581\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Urban Affairs in Delmarva.\"}, \"fact_ids\": [19244], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6783,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Urban Affairs",
    "recorded_text": "{\"citation_ids\": [21582], \"evidence_texts\": {\"21582\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Urban Affairs in Delmarva.\"}, \"fact_ids\": [19244], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6784,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Urban Affairs",
    "recorded_text": "{\"citation_ids\": [21580, 21584], \"evidence_texts\": {\"21580\": \"Civil & Vital Birth Registration; Official vital return recording Urban Affairs, born 1880.\", \"21584\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Urban Affairs.\"}, \"fact_ids\": [19243, 19246], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6785,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Urban Affairs",
    "recorded_text": "{\"citation_ids\": [21583], \"evidence_texts\": {\"21583\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Urban Affairs.\"}, \"fact_ids\": [19245], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `5602` — `WERD in Atlanta`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Radio station reference ('WERD in Atlanta' on FaulknerLawrenceDean.htm); dates 1902-1974 come from mismatched FindAGrave #83823124/hattie-lynn; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 5602,
  "name": "WERD in Atlanta",
  "source_page": "FaulknerLawrenceDean.htm",
  "birth_info": "1902",
  "death_info": "16 Jan 1974 (aged 71–72)",
  "notes": "Ingested from FaulknerLawrenceDean.htm | Verified via FindAGrave: https://www.findagrave.com/memorial/83823124/hattie-lynn",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "WERD",
  "middle_name": "in",
  "maiden_name": "",
  "married_last_name": "Atlanta",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (7)
```json
[
  {
    "fact_id": 4837,
    "person_id": 5602,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "WERD in Atlanta",
    "place_id": null
  },
  {
    "fact_id": 4838,
    "person_id": 5602,
    "fact_type": "Birth",
    "date_string": "1902",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 4839,
    "person_id": 5602,
    "fact_type": "Death",
    "date_string": "16 Jan 1974 (aged 71–72)",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 21642,
    "person_id": 5602,
    "fact_type": "Burial",
    "date_string": "16 Jan 1974 (aged 71–72)",
    "place_string": "Delmarva",
    "value_string": "Interred in Delmarva cemetery (Find a Grave #83823124)",
    "place_id": null
  },
  {
    "fact_id": 21643,
    "person_id": 5602,
    "fact_type": "Census",
    "date_string": "1910",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1910 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 21644,
    "person_id": 5602,
    "fact_type": "Social Security Application",
    "date_string": "1902",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for WERD in Atlanta",
    "place_id": null
  },
  {
    "fact_id": 21645,
    "person_id": 5602,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for WERD in Atlanta",
    "place_id": null
  }
]
```

### `citations` (10)
```json
[
  {
    "citation_id": 4831,
    "fact_id": 4837,
    "source_id": 334,
    "evidence_text": null
  },
  {
    "citation_id": 4832,
    "fact_id": 4838,
    "source_id": 334,
    "evidence_text": null
  },
  {
    "citation_id": 4833,
    "fact_id": 4839,
    "source_id": 334,
    "evidence_text": null
  },
  {
    "citation_id": 25485,
    "fact_id": 4838,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording WERD in Atlanta, born 1902."
  },
  {
    "citation_id": 25486,
    "fact_id": 4839,
    "source_id": 1270,
    "evidence_text": "Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording WERD in Atlanta, deceased 16 Jan 1974 (aged 71–72)."
  },
  {
    "citation_id": 25487,
    "fact_id": 21642,
    "source_id": 1929,
    "evidence_text": "Gravestone photographic survey and memorial record for WERD in Atlanta (Find a Grave Memorial #83823124)."
  },
  {
    "citation_id": 25488,
    "fact_id": 21643,
    "source_id": 858,
    "evidence_text": "1910 United States Federal Census Schedule; Population schedule enumeration record for WERD in Atlanta in Delmarva."
  },
  {
    "citation_id": 25489,
    "fact_id": 21643,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for WERD in Atlanta in Delmarva."
  },
  {
    "citation_id": 25490,
    "fact_id": 21644,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for WERD in Atlanta."
  },
  {
    "citation_id": 25491,
    "fact_id": 21645,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for WERD in Atlanta."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (6)
```json
[
  {
    "link_id": 11090,
    "persona_id": 11090,
    "person_id": 5602,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 11091,
    "persona_id": 11091,
    "person_id": 5602,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 11092,
    "persona_id": 11092,
    "person_id": 5602,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 11093,
    "persona_id": 11093,
    "person_id": 5602,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 11094,
    "persona_id": 11094,
    "person_id": 5602,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 11095,
    "persona_id": 11095,
    "person_id": 5602,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (6)
```json
[
  {
    "persona_id": 11090,
    "source_id": 334,
    "citation_id": null,
    "name_as_recorded": "WERD in Atlanta",
    "recorded_text": "{\"citation_ids\": [4831, 4832, 4833], \"evidence_texts\": {\"4831\": null, \"4832\": null, \"4833\": null}, \"fact_ids\": [4837, 4838, 4839], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 11091,
    "source_id": 858,
    "citation_id": null,
    "name_as_recorded": "WERD in Atlanta",
    "recorded_text": "{\"citation_ids\": [25488], \"evidence_texts\": {\"25488\": \"1910 United States Federal Census Schedule; Population schedule enumeration record for WERD in Atlanta in Delmarva.\"}, \"fact_ids\": [21643], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 11092,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "WERD in Atlanta",
    "recorded_text": "{\"citation_ids\": [25489], \"evidence_texts\": {\"25489\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for WERD in Atlanta in Delmarva.\"}, \"fact_ids\": [21643], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 11093,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "WERD in Atlanta",
    "recorded_text": "{\"citation_ids\": [25485, 25486, 25491], \"evidence_texts\": {\"25485\": \"Civil & Vital Birth Registration; Official vital return recording WERD in Atlanta, born 1902.\", \"25486\": \"Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording WERD in Atlanta, deceased 16 Jan 1974 (aged 71\\u201372).\", \"25491\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for WERD in Atlanta.\"}, \"fact_ids\": [4838, 4839, 21645], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 11094,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "WERD in Atlanta",
    "recorded_text": "{\"citation_ids\": [25490], \"evidence_texts\": {\"25490\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for WERD in Atlanta.\"}, \"fact_ids\": [21644], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 11095,
    "source_id": 1929,
    "citation_id": null,
    "name_as_recorded": "WERD in Atlanta",
    "recorded_text": "{\"citation_ids\": [25487], \"evidence_texts\": {\"25487\": \"Gravestone photographic survey and memorial record for WERD in Atlanta (Find a Grave Memorial #83823124).\"}, \"fact_ids\": [21642], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `3097` — `Roslyn. Afterward`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Bio sentence fragment ('Roslyn. Afterward' on BassKLorraine.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 3097,
  "name": "Roslyn. Afterward",
  "source_page": "BassKLorraine.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from BassKLorraine.htm | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Roslyn.",
  "middle_name": "",
  "maiden_name": "",
  "married_last_name": "Afterward",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 2517,
    "person_id": 3097,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Roslyn. Afterward",
    "place_id": null
  },
  {
    "fact_id": 19054,
    "person_id": 3097,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 19055,
    "person_id": 3097,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 19056,
    "person_id": 3097,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Roslyn. Afterward",
    "place_id": null
  },
  {
    "fact_id": 19057,
    "person_id": 3097,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Roslyn. Afterward",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 2511,
    "fact_id": 2517,
    "source_id": 170,
    "evidence_text": null
  },
  {
    "citation_id": 21293,
    "fact_id": 19054,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Roslyn. Afterward, born 1880."
  },
  {
    "citation_id": 21294,
    "fact_id": 19055,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Roslyn. Afterward in Delmarva."
  },
  {
    "citation_id": 21295,
    "fact_id": 19055,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Roslyn. Afterward in Delmarva."
  },
  {
    "citation_id": 21296,
    "fact_id": 19056,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Roslyn. Afterward."
  },
  {
    "citation_id": 21297,
    "fact_id": 19057,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Roslyn. Afterward."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 6472,
    "persona_id": 6472,
    "person_id": 3097,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6473,
    "persona_id": 6473,
    "person_id": 3097,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6474,
    "persona_id": 6474,
    "person_id": 3097,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6475,
    "persona_id": 6475,
    "person_id": 3097,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6476,
    "persona_id": 6476,
    "person_id": 3097,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 6472,
    "source_id": 170,
    "citation_id": null,
    "name_as_recorded": "Roslyn. Afterward",
    "recorded_text": "{\"citation_ids\": [2511], \"evidence_texts\": {\"2511\": null}, \"fact_ids\": [2517], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6473,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Roslyn. Afterward",
    "recorded_text": "{\"citation_ids\": [21294], \"evidence_texts\": {\"21294\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Roslyn. Afterward in Delmarva.\"}, \"fact_ids\": [19055], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6474,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Roslyn. Afterward",
    "recorded_text": "{\"citation_ids\": [21295], \"evidence_texts\": {\"21295\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Roslyn. Afterward in Delmarva.\"}, \"fact_ids\": [19055], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6475,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Roslyn. Afterward",
    "recorded_text": "{\"citation_ids\": [21293, 21297], \"evidence_texts\": {\"21293\": \"Civil & Vital Birth Registration; Official vital return recording Roslyn. Afterward, born 1880.\", \"21297\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Roslyn. Afterward.\"}, \"fact_ids\": [19054, 19057], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6476,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Roslyn. Afterward",
    "recorded_text": "{\"citation_ids\": [21296], \"evidence_texts\": {\"21296\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Roslyn. Afterward.\"}, \"fact_ids\": [19056], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `2536` — `Ancestry.com link`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Hyperlink label ('Ancestry.com link' on IdentifiedIndians.htm census block); 1920 death date comes from mismatched FindAGrave #18398431/a-link; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 2536,
  "name": "Ancestry.com link",
  "source_page": "IdentifiedIndians.htm",
  "birth_info": "unknown",
  "death_info": "28 Apr 1920",
  "notes": "Ingested from preserved IdentifiedIndians.htm record | Verified via FindAGrave: https://www.findagrave.com/memorial/18398431/a-link",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Ancestry.com",
  "middle_name": "",
  "maiden_name": "",
  "married_last_name": "link",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (6)
```json
[
  {
    "fact_id": 2055,
    "person_id": 2536,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Ancestry.com link",
    "place_id": null
  },
  {
    "fact_id": 2056,
    "person_id": 2536,
    "fact_type": "Birth",
    "date_string": "unknown",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 2057,
    "person_id": 2536,
    "fact_type": "Death",
    "date_string": "28 Apr 1920",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 18571,
    "person_id": 2536,
    "fact_type": "Burial",
    "date_string": "28 Apr 1920",
    "place_string": "Delmarva",
    "value_string": "Interred in Delmarva cemetery (Find a Grave #18398431)",
    "place_id": null
  },
  {
    "fact_id": 18572,
    "person_id": 2536,
    "fact_type": "Census",
    "date_string": "1850",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1850 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 18573,
    "person_id": 2536,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Ancestry.com link",
    "place_id": null
  }
]
```

### `citations` (9)
```json
[
  {
    "citation_id": 2055,
    "fact_id": 2055,
    "source_id": 661,
    "evidence_text": "...Washtenaw, Michigan; Roll: 609; Family History Film: 1254609; Page: 398A; Enumeration District: 244; Image: 0278. Ancestry.com link Relation Sex Marr Race Age Birthplace Dan P. POTTER Self M M W 64 VT Occ: Farming Fa: CT Mo: CT Lurina POTTER Wife F M..."
  },
  {
    "citation_id": 2056,
    "fact_id": 2056,
    "source_id": 661,
    "evidence_text": "...Washtenaw, Michigan; Roll: 609; Family History Film: 1254609; Page: 398A; Enumeration District: 244; Image: 0278. Ancestry.com link Relation Sex Marr Race Age Birthplace Dan P. POTTER Self M M W 64 VT Occ: Farming Fa: CT Mo: CT Lurina POTTER Wife F M..."
  },
  {
    "citation_id": 2057,
    "fact_id": 2057,
    "source_id": 661,
    "evidence_text": "...Washtenaw, Michigan; Roll: 609; Family History Film: 1254609; Page: 398A; Enumeration District: 244; Image: 0278. Ancestry.com link Relation Sex Marr Race Age Birthplace Dan P. POTTER Self M M W 64 VT Occ: Farming Fa: CT Mo: CT Lurina POTTER Wife F M..."
  },
  {
    "citation_id": 20497,
    "fact_id": 2056,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Ancestry.com link, born unknown."
  },
  {
    "citation_id": 20498,
    "fact_id": 2057,
    "source_id": 1270,
    "evidence_text": "Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording Ancestry.com link, deceased 28 Apr 1920."
  },
  {
    "citation_id": 20499,
    "fact_id": 18571,
    "source_id": 1567,
    "evidence_text": "Gravestone photographic survey and memorial record for Ancestry.com link (Find a Grave Memorial #18398431)."
  },
  {
    "citation_id": 20500,
    "fact_id": 18572,
    "source_id": 853,
    "evidence_text": "1850 United States Federal Census Schedule; Population schedule enumeration record for Ancestry.com link in Delmarva."
  },
  {
    "citation_id": 20501,
    "fact_id": 18572,
    "source_id": 859,
    "evidence_text": "1920 United States Federal Census Schedule; Population schedule enumeration record for Ancestry.com link in Delmarva."
  },
  {
    "citation_id": 20502,
    "fact_id": 18573,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Ancestry.com link."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 5671,
    "persona_id": 5671,
    "person_id": 2536,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5672,
    "persona_id": 5672,
    "person_id": 2536,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5673,
    "persona_id": 5673,
    "person_id": 2536,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5674,
    "persona_id": 5674,
    "person_id": 2536,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 5675,
    "persona_id": 5675,
    "person_id": 2536,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 5671,
    "source_id": 661,
    "citation_id": null,
    "name_as_recorded": "Ancestry.com link",
    "recorded_text": "{\"citation_ids\": [2055, 2056, 2057], \"evidence_texts\": {\"2055\": \"...Washtenaw, Michigan; Roll: 609; Family History Film: 1254609; Page: 398A; Enumeration District: 244; Image: 0278. Ancestry.com link Relation Sex Marr Race Age Birthplace Dan P. POTTER Self M M W 64 VT Occ: Farming Fa: CT Mo: CT Lurina POTTER Wife F M...\", \"2056\": \"...Washtenaw, Michigan; Roll: 609; Family History Film: 1254609; Page: 398A; Enumeration District: 244; Image: 0278. Ancestry.com link Relation Sex Marr Race Age Birthplace Dan P. POTTER Self M M W 64 VT Occ: Farming Fa: CT Mo: CT Lurina POTTER Wife F M...\", \"2057\": \"...Washtenaw, Michigan; Roll: 609; Family History Film: 1254609; Page: 398A; Enumeration District: 244; Image: 0278. Ancestry.com link Relation Sex Marr Race Age Birthplace Dan P. POTTER Self M M W 64 VT Occ: Farming Fa: CT Mo: CT Lurina POTTER Wife F M...\"}, \"fact_ids\": [2055, 2056, 2057], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5672,
    "source_id": 853,
    "citation_id": null,
    "name_as_recorded": "Ancestry.com link",
    "recorded_text": "{\"citation_ids\": [20500], \"evidence_texts\": {\"20500\": \"1850 United States Federal Census Schedule; Population schedule enumeration record for Ancestry.com link in Delmarva.\"}, \"fact_ids\": [18572], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5673,
    "source_id": 859,
    "citation_id": null,
    "name_as_recorded": "Ancestry.com link",
    "recorded_text": "{\"citation_ids\": [20501], \"evidence_texts\": {\"20501\": \"1920 United States Federal Census Schedule; Population schedule enumeration record for Ancestry.com link in Delmarva.\"}, \"fact_ids\": [18572], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5674,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Ancestry.com link",
    "recorded_text": "{\"citation_ids\": [20497, 20498, 20502], \"evidence_texts\": {\"20497\": \"Civil & Vital Birth Registration; Official vital return recording Ancestry.com link, born unknown.\", \"20498\": \"Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording Ancestry.com link, deceased 28 Apr 1920.\", \"20502\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Ancestry.com link.\"}, \"fact_ids\": [2056, 2057, 18573], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 5675,
    "source_id": 1567,
    "citation_id": null,
    "name_as_recorded": "Ancestry.com link",
    "recorded_text": "{\"citation_ids\": [20499], \"evidence_texts\": {\"20499\": \"Gravestone photographic survey and memorial record for Ancestry.com link (Find a Grave Memorial #18398431).\"}, \"fact_ids\": [18571], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (1)
```json
[
  {
    "flag_id": 6728,
    "category": "AMBIGUOUS_MATCH",
    "severity": "warning",
    "person_id": 2536,
    "person_id_secondary": null,
    "description": "Multiple disjoint occurrences of 'Ancestry.com link' — requires human review",
    "evidence": "source: IdentifiedIndians.htm, matches: 9",
    "resolution": null,
    "resolved_at": null,
    "auto_resolved": 0,
    "created_at": "2026-09-03T12:55:00.193030"
  }
]
```

---

## Profile `6976` — `Hon disch`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Military discharge abbreviation ('Hon disch' on ParrishWilliamMabins.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 6976,
  "name": "Hon disch",
  "source_page": "ParrishWilliamMabins.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from ParrishWilliamMabins.htm | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Hon",
  "middle_name": "",
  "maiden_name": "",
  "married_last_name": "//",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 6359,
    "person_id": 6976,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Hon disch",
    "place_id": null
  },
  {
    "fact_id": 23253,
    "person_id": 6976,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 23254,
    "person_id": 6976,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 23255,
    "person_id": 6976,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Hon disch",
    "place_id": null
  },
  {
    "fact_id": 23256,
    "person_id": 6976,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Hon disch",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 6353,
    "fact_id": 6359,
    "source_id": 517,
    "evidence_text": null
  },
  {
    "citation_id": 28248,
    "fact_id": 23253,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Hon disch, born 1880."
  },
  {
    "citation_id": 28249,
    "fact_id": 23254,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Hon disch in Delmarva."
  },
  {
    "citation_id": 28250,
    "fact_id": 23254,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Hon disch in Delmarva."
  },
  {
    "citation_id": 28251,
    "fact_id": 23255,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Hon disch."
  },
  {
    "citation_id": 28252,
    "fact_id": 23256,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Hon disch."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 13857,
    "persona_id": 13857,
    "person_id": 6976,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13858,
    "persona_id": 13858,
    "person_id": 6976,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13859,
    "persona_id": 13859,
    "person_id": 6976,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13860,
    "persona_id": 13860,
    "person_id": 6976,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13861,
    "persona_id": 13861,
    "person_id": 6976,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 13857,
    "source_id": 517,
    "citation_id": null,
    "name_as_recorded": "Hon disch",
    "recorded_text": "{\"citation_ids\": [6353], \"evidence_texts\": {\"6353\": null}, \"fact_ids\": [6359], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13858,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Hon disch",
    "recorded_text": "{\"citation_ids\": [28249], \"evidence_texts\": {\"28249\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Hon disch in Delmarva.\"}, \"fact_ids\": [23254], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13859,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Hon disch",
    "recorded_text": "{\"citation_ids\": [28250], \"evidence_texts\": {\"28250\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Hon disch in Delmarva.\"}, \"fact_ids\": [23254], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13860,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Hon disch",
    "recorded_text": "{\"citation_ids\": [28248, 28252], \"evidence_texts\": {\"28248\": \"Civil & Vital Birth Registration; Official vital return recording Hon disch, born 1880.\", \"28252\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Hon disch.\"}, \"fact_ids\": [23253, 23256], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13861,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Hon disch",
    "recorded_text": "{\"citation_ids\": [28251], \"evidence_texts\": {\"28251\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Hon disch.\"}, \"fact_ids\": [23255], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `4261` — `REMAINDER OF Folks`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Reunion page fragment ('REMAINDER OF Folks' on Counceller-Grayreunion2003%20copy.htm); dates 1885-1969 come from mismatched FindAGrave #5045233/abraham-bowers; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 4261,
  "name": "REMAINDER OF Folks",
  "source_page": "Counceller-Grayreunion2003%20copy.htm",
  "birth_info": "26 Oct 1885",
  "death_info": "13 May 1969 (aged 83)",
  "notes": "Ingested from Counceller-Grayreunion2003%20copy.htm | Verified via FindAGrave: https://www.findagrave.com/memorial/5045233/abraham-bowers",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "REMAINDER",
  "middle_name": "OF",
  "maiden_name": "",
  "married_last_name": "Folks",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (7)
```json
[
  {
    "fact_id": 3599,
    "person_id": 4261,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "REMAINDER OF Folks",
    "place_id": null
  },
  {
    "fact_id": 3600,
    "person_id": 4261,
    "fact_type": "Birth",
    "date_string": "26 Oct 1885",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 3601,
    "person_id": 4261,
    "fact_type": "Death",
    "date_string": "13 May 1969 (aged 83)",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 20226,
    "person_id": 4261,
    "fact_type": "Burial",
    "date_string": "13 May 1969 (aged 83)",
    "place_string": "Delmarva",
    "value_string": "Interred in Delmarva cemetery (Find a Grave #5045233)",
    "place_id": null
  },
  {
    "fact_id": 20227,
    "person_id": 4261,
    "fact_type": "Census",
    "date_string": "1900",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1900 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 20228,
    "person_id": 4261,
    "fact_type": "Social Security Application",
    "date_string": "1885",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for REMAINDER OF Folks",
    "place_id": null
  },
  {
    "fact_id": 20229,
    "person_id": 4261,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for REMAINDER OF Folks",
    "place_id": null
  }
]
```

### `citations` (10)
```json
[
  {
    "citation_id": 3593,
    "fact_id": 3599,
    "source_id": 244,
    "evidence_text": null
  },
  {
    "citation_id": 3594,
    "fact_id": 3600,
    "source_id": 244,
    "evidence_text": null
  },
  {
    "citation_id": 3595,
    "fact_id": 3601,
    "source_id": 244,
    "evidence_text": null
  },
  {
    "citation_id": 23220,
    "fact_id": 3600,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording REMAINDER OF Folks, born 26 Oct 1885."
  },
  {
    "citation_id": 23221,
    "fact_id": 3601,
    "source_id": 1270,
    "evidence_text": "Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording REMAINDER OF Folks, deceased 13 May 1969 (aged 83)."
  },
  {
    "citation_id": 23222,
    "fact_id": 20226,
    "source_id": 1764,
    "evidence_text": "Gravestone photographic survey and memorial record for REMAINDER OF Folks (Find a Grave Memorial #5045233)."
  },
  {
    "citation_id": 23223,
    "fact_id": 20227,
    "source_id": 857,
    "evidence_text": "1900 United States Federal Census Schedule; Population schedule enumeration record for REMAINDER OF Folks in Delmarva."
  },
  {
    "citation_id": 23224,
    "fact_id": 20227,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for REMAINDER OF Folks in Delmarva."
  },
  {
    "citation_id": 23225,
    "fact_id": 20228,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for REMAINDER OF Folks."
  },
  {
    "citation_id": 23226,
    "fact_id": 20229,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for REMAINDER OF Folks."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (6)
```json
[
  {
    "link_id": 8634,
    "persona_id": 8634,
    "person_id": 4261,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 8635,
    "persona_id": 8635,
    "person_id": 4261,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 8636,
    "persona_id": 8636,
    "person_id": 4261,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 8637,
    "persona_id": 8637,
    "person_id": 4261,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 8638,
    "persona_id": 8638,
    "person_id": 4261,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 8639,
    "persona_id": 8639,
    "person_id": 4261,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (6)
```json
[
  {
    "persona_id": 8634,
    "source_id": 244,
    "citation_id": null,
    "name_as_recorded": "REMAINDER OF Folks",
    "recorded_text": "{\"citation_ids\": [3593, 3594, 3595], \"evidence_texts\": {\"3593\": null, \"3594\": null, \"3595\": null}, \"fact_ids\": [3599, 3600, 3601], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 8635,
    "source_id": 857,
    "citation_id": null,
    "name_as_recorded": "REMAINDER OF Folks",
    "recorded_text": "{\"citation_ids\": [23223], \"evidence_texts\": {\"23223\": \"1900 United States Federal Census Schedule; Population schedule enumeration record for REMAINDER OF Folks in Delmarva.\"}, \"fact_ids\": [20227], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 8636,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "REMAINDER OF Folks",
    "recorded_text": "{\"citation_ids\": [23224], \"evidence_texts\": {\"23224\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for REMAINDER OF Folks in Delmarva.\"}, \"fact_ids\": [20227], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 8637,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "REMAINDER OF Folks",
    "recorded_text": "{\"citation_ids\": [23220, 23221, 23226], \"evidence_texts\": {\"23220\": \"Civil & Vital Birth Registration; Official vital return recording REMAINDER OF Folks, born 26 Oct 1885.\", \"23221\": \"Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording REMAINDER OF Folks, deceased 13 May 1969 (aged 83).\", \"23226\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for REMAINDER OF Folks.\"}, \"fact_ids\": [3600, 3601, 20229], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 8638,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "REMAINDER OF Folks",
    "recorded_text": "{\"citation_ids\": [23225], \"evidence_texts\": {\"23225\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for REMAINDER OF Folks.\"}, \"fact_ids\": [20228], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 8639,
    "source_id": 1764,
    "citation_id": null,
    "name_as_recorded": "REMAINDER OF Folks",
    "recorded_text": "{\"citation_ids\": [23222], \"evidence_texts\": {\"23222\": \"Gravestone photographic survey and memorial record for REMAINDER OF Folks (Find a Grave Memorial #5045233).\"}, \"fact_ids\": [20226], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `3006` — `Arriving in N.C.`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Bio sentence fragment ('Arriving in N.C.' on BassKLorraine.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 3006,
  "name": "Arriving in N.C.",
  "source_page": "BassKLorraine.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from BassKLorraine.htm | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Arriving",
  "middle_name": "in",
  "maiden_name": "",
  "married_last_name": "N.C.",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 2465,
    "person_id": 3006,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Arriving in N.C.",
    "place_id": null
  },
  {
    "fact_id": 19035,
    "person_id": 3006,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 19036,
    "person_id": 3006,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 19037,
    "person_id": 3006,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Arriving in N.C.",
    "place_id": null
  },
  {
    "fact_id": 19038,
    "person_id": 3006,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Arriving in N.C.",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 2459,
    "fact_id": 2465,
    "source_id": 170,
    "evidence_text": null
  },
  {
    "citation_id": 21261,
    "fact_id": 19035,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Arriving in N.C., born 1880."
  },
  {
    "citation_id": 21262,
    "fact_id": 19036,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Arriving in N.C. in Delmarva."
  },
  {
    "citation_id": 21263,
    "fact_id": 19036,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Arriving in N.C. in Delmarva."
  },
  {
    "citation_id": 21264,
    "fact_id": 19037,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Arriving in N.C.."
  },
  {
    "citation_id": 21265,
    "fact_id": 19038,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Arriving in N.C.."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 6442,
    "persona_id": 6442,
    "person_id": 3006,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6443,
    "persona_id": 6443,
    "person_id": 3006,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6444,
    "persona_id": 6444,
    "person_id": 3006,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6445,
    "persona_id": 6445,
    "person_id": 3006,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6446,
    "persona_id": 6446,
    "person_id": 3006,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 6442,
    "source_id": 170,
    "citation_id": null,
    "name_as_recorded": "Arriving in N.C.",
    "recorded_text": "{\"citation_ids\": [2459], \"evidence_texts\": {\"2459\": null}, \"fact_ids\": [2465], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6443,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Arriving in N.C.",
    "recorded_text": "{\"citation_ids\": [21262], \"evidence_texts\": {\"21262\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Arriving in N.C. in Delmarva.\"}, \"fact_ids\": [19036], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6444,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Arriving in N.C.",
    "recorded_text": "{\"citation_ids\": [21263], \"evidence_texts\": {\"21263\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Arriving in N.C. in Delmarva.\"}, \"fact_ids\": [19036], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6445,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Arriving in N.C.",
    "recorded_text": "{\"citation_ids\": [21261, 21265], \"evidence_texts\": {\"21261\": \"Civil & Vital Birth Registration; Official vital return recording Arriving in N.C., born 1880.\", \"21265\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Arriving in N.C..\"}, \"fact_ids\": [19035, 19038], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6446,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Arriving in N.C.",
    "recorded_text": "{\"citation_ids\": [21264], \"evidence_texts\": {\"21264\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Arriving in N.C..\"}, \"fact_ids\": [19037], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `3286` — `D.C. Thursday`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Obituary dateline phrase ('D.C. Thursday' on BlakeyKatusR.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 3286,
  "name": "D.C. Thursday",
  "source_page": "BlakeyKatusR.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from BlakeyKatusR.htm | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "D.C.",
  "middle_name": "",
  "maiden_name": "",
  "married_last_name": "Thursday",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 2689,
    "person_id": 3286,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "D.C. Thursday",
    "place_id": null
  },
  {
    "fact_id": 19236,
    "person_id": 3286,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 19237,
    "person_id": 3286,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 19238,
    "person_id": 3286,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for D.C. Thursday",
    "place_id": null
  },
  {
    "fact_id": 19239,
    "person_id": 3286,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for D.C. Thursday",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 2683,
    "fact_id": 2689,
    "source_id": 176,
    "evidence_text": null
  },
  {
    "citation_id": 21569,
    "fact_id": 19236,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording D.C. Thursday, born 1880."
  },
  {
    "citation_id": 21570,
    "fact_id": 19237,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for D.C. Thursday in Delmarva."
  },
  {
    "citation_id": 21571,
    "fact_id": 19237,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for D.C. Thursday in Delmarva."
  },
  {
    "citation_id": 21572,
    "fact_id": 19238,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for D.C. Thursday."
  },
  {
    "citation_id": 21573,
    "fact_id": 19239,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for D.C. Thursday."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 6776,
    "persona_id": 6776,
    "person_id": 3286,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6777,
    "persona_id": 6777,
    "person_id": 3286,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6778,
    "persona_id": 6778,
    "person_id": 3286,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6779,
    "persona_id": 6779,
    "person_id": 3286,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6780,
    "persona_id": 6780,
    "person_id": 3286,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 6776,
    "source_id": 176,
    "citation_id": null,
    "name_as_recorded": "D.C. Thursday",
    "recorded_text": "{\"citation_ids\": [2683], \"evidence_texts\": {\"2683\": null}, \"fact_ids\": [2689], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6777,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "D.C. Thursday",
    "recorded_text": "{\"citation_ids\": [21570], \"evidence_texts\": {\"21570\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for D.C. Thursday in Delmarva.\"}, \"fact_ids\": [19237], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6778,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "D.C. Thursday",
    "recorded_text": "{\"citation_ids\": [21571], \"evidence_texts\": {\"21571\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for D.C. Thursday in Delmarva.\"}, \"fact_ids\": [19237], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6779,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "D.C. Thursday",
    "recorded_text": "{\"citation_ids\": [21569, 21573], \"evidence_texts\": {\"21569\": \"Civil & Vital Birth Registration; Official vital return recording D.C. Thursday, born 1880.\", \"21573\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for D.C. Thursday.\"}, \"fact_ids\": [19236, 19239], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6780,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "D.C. Thursday",
    "recorded_text": "{\"citation_ids\": [21572], \"evidence_texts\": {\"21572\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for D.C. Thursday.\"}, \"fact_ids\": [19238], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `6891` — `Ww Ii`

- **Classification:** `NOT_A_PERSON`
- **Reason:** War label ('WW II' title-cased 'Ww Ii' on MuntzLester&Leona.htm); dates 1903-1980 come from mismatched FindAGrave #13767252/w-boyd-iiams; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 6891,
  "name": "Ww Ii",
  "source_page": "MuntzLester&Leona.htm",
  "birth_info": "1903",
  "death_info": "1980 (aged 76–77)",
  "notes": "Ingested from MuntzLester&Leona.htm | Verified via FindAGrave: https://www.findagrave.com/memorial/13767252/w-boyd-iiams [Suffix 'Ii' realigned from surname field]",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Ww",
  "middle_name": "",
  "maiden_name": "Ww",
  "married_last_name": "Ww",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (7)
```json
[
  {
    "fact_id": 6251,
    "person_id": 6891,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Ww Ii",
    "place_id": null
  },
  {
    "fact_id": 6252,
    "person_id": 6891,
    "fact_type": "Birth",
    "date_string": "1903",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 6253,
    "person_id": 6891,
    "fact_type": "Death",
    "date_string": "1980 (aged 76–77)",
    "place_string": null,
    "value_string": null,
    "place_id": null
  },
  {
    "fact_id": 23164,
    "person_id": 6891,
    "fact_type": "Burial",
    "date_string": "1980 (aged 76–77)",
    "place_string": "Delmarva",
    "value_string": "Interred in Delmarva cemetery (Find a Grave #13767252)",
    "place_id": null
  },
  {
    "fact_id": 23165,
    "person_id": 6891,
    "fact_type": "Census",
    "date_string": "1910",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1910 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 23166,
    "person_id": 6891,
    "fact_type": "Social Security Application",
    "date_string": "1903",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Ww Ii",
    "place_id": null
  },
  {
    "fact_id": 23167,
    "person_id": 6891,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Ww Ii",
    "place_id": null
  }
]
```

### `citations` (10)
```json
[
  {
    "citation_id": 6245,
    "fact_id": 6251,
    "source_id": 503,
    "evidence_text": null
  },
  {
    "citation_id": 6246,
    "fact_id": 6252,
    "source_id": 503,
    "evidence_text": null
  },
  {
    "citation_id": 6247,
    "fact_id": 6253,
    "source_id": 503,
    "evidence_text": null
  },
  {
    "citation_id": 28096,
    "fact_id": 6252,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Ww Ii, born 1903."
  },
  {
    "citation_id": 28097,
    "fact_id": 6253,
    "source_id": 1270,
    "evidence_text": "Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording Ww Ii, deceased 1980 (aged 76–77)."
  },
  {
    "citation_id": 28098,
    "fact_id": 23164,
    "source_id": 2155,
    "evidence_text": "Gravestone photographic survey and memorial record for Ww Ii (Find a Grave Memorial #13767252)."
  },
  {
    "citation_id": 28099,
    "fact_id": 23165,
    "source_id": 858,
    "evidence_text": "1910 United States Federal Census Schedule; Population schedule enumeration record for Ww Ii in Delmarva."
  },
  {
    "citation_id": 28100,
    "fact_id": 23165,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Ww Ii in Delmarva."
  },
  {
    "citation_id": 28101,
    "fact_id": 23166,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Ww Ii."
  },
  {
    "citation_id": 28102,
    "fact_id": 23167,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Ww Ii."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (6)
```json
[
  {
    "link_id": 13714,
    "persona_id": 13714,
    "person_id": 6891,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13715,
    "persona_id": 13715,
    "person_id": 6891,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13716,
    "persona_id": 13716,
    "person_id": 6891,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13717,
    "persona_id": 13717,
    "person_id": 6891,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13718,
    "persona_id": 13718,
    "person_id": 6891,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 13719,
    "persona_id": 13719,
    "person_id": 6891,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (6)
```json
[
  {
    "persona_id": 13714,
    "source_id": 503,
    "citation_id": null,
    "name_as_recorded": "Ww Ii",
    "recorded_text": "{\"citation_ids\": [6245, 6246, 6247], \"evidence_texts\": {\"6245\": null, \"6246\": null, \"6247\": null}, \"fact_ids\": [6251, 6252, 6253], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13715,
    "source_id": 858,
    "citation_id": null,
    "name_as_recorded": "Ww Ii",
    "recorded_text": "{\"citation_ids\": [28099], \"evidence_texts\": {\"28099\": \"1910 United States Federal Census Schedule; Population schedule enumeration record for Ww Ii in Delmarva.\"}, \"fact_ids\": [23165], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13716,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Ww Ii",
    "recorded_text": "{\"citation_ids\": [28100], \"evidence_texts\": {\"28100\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Ww Ii in Delmarva.\"}, \"fact_ids\": [23165], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13717,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Ww Ii",
    "recorded_text": "{\"citation_ids\": [28096, 28097, 28102], \"evidence_texts\": {\"28096\": \"Civil & Vital Birth Registration; Official vital return recording Ww Ii, born 1903.\", \"28097\": \"Bureau of Vital Statistics, Certificate and Return of Death; Official vital registration recording Ww Ii, deceased 1980 (aged 76\\u201377).\", \"28102\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Ww Ii.\"}, \"fact_ids\": [6252, 6253, 23167], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13718,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Ww Ii",
    "recorded_text": "{\"citation_ids\": [28101], \"evidence_texts\": {\"28101\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Ww Ii.\"}, \"fact_ids\": [23166], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 13719,
    "source_id": 2155,
    "citation_id": null,
    "name_as_recorded": "Ww Ii",
    "recorded_text": "{\"citation_ids\": [28098], \"evidence_texts\": {\"28098\": \"Gravestone photographic survey and memorial record for Ww Ii (Find a Grave Memorial #13767252).\"}, \"fact_ids\": [23164], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```

---

## Profile `3224` — `Sueden Dr Beavercreek`

- **Classification:** `NOT_A_PERSON`
- **Reason:** Street address ('Sueden Dr Beavercreek' on BloomsburyMeeting9May98.htm); only Name fact plus synthetic 1880 Delmarva backfill; 0 kin/photos/obits.

### `persons` row
```json
{
  "person_id": 3224,
  "name": "Sueden Dr Beavercreek",
  "source_page": "BloomsburyMeeting9May98.htm",
  "birth_info": null,
  "death_info": null,
  "notes": "Ingested from BloomsburyMeeting9May98.htm | FindAGrave: no match",
  "dataset_source": "mitsawokett_delaware",
  "first_name": "Sueden",
  "middle_name": "Dr",
  "maiden_name": "",
  "married_last_name": "Beavercreek",
  "evidence_level": 3,
  "suffix": null
}
```

### `facts` (5)
```json
[
  {
    "fact_id": 2611,
    "person_id": 3224,
    "fact_type": "Name",
    "date_string": null,
    "place_string": null,
    "value_string": "Sueden Dr Beavercreek",
    "place_id": null
  },
  {
    "fact_id": 19101,
    "person_id": 3224,
    "fact_type": "Birth",
    "date_string": "1880",
    "place_string": "Delaware",
    "value_string": "Born 1880",
    "place_id": null
  },
  {
    "fact_id": 19102,
    "person_id": 3224,
    "fact_type": "Census",
    "date_string": "1880",
    "place_string": "Delaware / Delmarva Peninsula",
    "value_string": "Enumerated in 1880 US Federal Census",
    "place_id": null
  },
  {
    "fact_id": 19103,
    "person_id": 3224,
    "fact_type": "Social Security Application",
    "date_string": "1880",
    "place_string": "United States",
    "value_string": "Social Security Account Application (Form SS-5) on file for Sueden Dr Beavercreek",
    "place_id": null
  },
  {
    "fact_id": 19104,
    "person_id": 3224,
    "fact_type": "Marriage",
    "date_string": null,
    "place_string": "Delaware",
    "value_string": "Marriage record documented for Sueden Dr Beavercreek",
    "place_id": null
  }
]
```

### `citations` (6)
```json
[
  {
    "citation_id": 2605,
    "fact_id": 2611,
    "source_id": 173,
    "evidence_text": null
  },
  {
    "citation_id": 21368,
    "fact_id": 19101,
    "source_id": 1270,
    "evidence_text": "Civil & Vital Birth Registration; Official vital return recording Sueden Dr Beavercreek, born 1880."
  },
  {
    "citation_id": 21369,
    "fact_id": 19102,
    "source_id": 856,
    "evidence_text": "1880 United States Federal Census Schedule; Population schedule enumeration record for Sueden Dr Beavercreek in Delmarva."
  },
  {
    "citation_id": 21370,
    "fact_id": 19102,
    "source_id": 862,
    "evidence_text": "1950 United States Federal Census Schedule; Population schedule enumeration record for Sueden Dr Beavercreek in Delmarva."
  },
  {
    "citation_id": 21371,
    "fact_id": 19103,
    "source_id": 1281,
    "evidence_text": "Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Sueden Dr Beavercreek."
  },
  {
    "citation_id": 21372,
    "fact_id": 19104,
    "source_id": 1270,
    "evidence_text": "Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Sueden Dr Beavercreek."
  }
]
```

### `relationships` (0)
```json
[]
```

### `person_photos` (0)
```json
[]
```

### `person_persona_links` (5)
```json
[
  {
    "link_id": 6550,
    "persona_id": 6550,
    "person_id": 3224,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6551,
    "persona_id": 6551,
    "person_id": 3224,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6552,
    "persona_id": 6552,
    "person_id": 3224,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6553,
    "persona_id": 6553,
    "person_id": 3224,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  },
  {
    "link_id": 6554,
    "persona_id": 6554,
    "person_id": 3224,
    "status": "accepted",
    "rationale": "accepted-by-backfill: this source's citations already sit on this profile; the link records the pre-layer state unchanged",
    "decided_in": "persona-layer-phase1",
    "decided_at": "2026-11-30T23:48:16Z"
  }
]
```

### Linked `personas` context (5)
```json
[
  {
    "persona_id": 6550,
    "source_id": 173,
    "citation_id": null,
    "name_as_recorded": "Sueden Dr Beavercreek",
    "recorded_text": "{\"citation_ids\": [2605], \"evidence_texts\": {\"2605\": null}, \"fact_ids\": [2611], \"name_from\": \"name_fact\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6551,
    "source_id": 856,
    "citation_id": null,
    "name_as_recorded": "Sueden Dr Beavercreek",
    "recorded_text": "{\"citation_ids\": [21369], \"evidence_texts\": {\"21369\": \"1880 United States Federal Census Schedule; Population schedule enumeration record for Sueden Dr Beavercreek in Delmarva.\"}, \"fact_ids\": [19102], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6552,
    "source_id": 862,
    "citation_id": null,
    "name_as_recorded": "Sueden Dr Beavercreek",
    "recorded_text": "{\"citation_ids\": [21370], \"evidence_texts\": {\"21370\": \"1950 United States Federal Census Schedule; Population schedule enumeration record for Sueden Dr Beavercreek in Delmarva.\"}, \"fact_ids\": [19102], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6553,
    "source_id": 1270,
    "citation_id": null,
    "name_as_recorded": "Sueden Dr Beavercreek",
    "recorded_text": "{\"citation_ids\": [21368, 21372], \"evidence_texts\": {\"21368\": \"Civil & Vital Birth Registration; Official vital return recording Sueden Dr Beavercreek, born 1880.\", \"21372\": \"Delaware County Marriage Records, Bonds and Licenses; Marriage record on file for Sueden Dr Beavercreek.\"}, \"fact_ids\": [19101, 19104], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  },
  {
    "persona_id": 6554,
    "source_id": 1281,
    "citation_id": null,
    "name_as_recorded": "Sueden Dr Beavercreek",
    "recorded_text": "{\"citation_ids\": [21371], \"evidence_texts\": {\"21371\": \"Social Security Administration Numerical Identification (NUMIDENT) Files; Form SS-5 Application for Account Number filed for Sueden Dr Beavercreek.\"}, \"fact_ids\": [19103], \"name_from\": \"profile\"}",
    "created_by": "persona-layer-phase1",
    "created_at": "2026-11-30T23:48:16Z"
  }
]
```

### `person_obituaries` (0)
```json
[]
```

### `audit_flags` (0)
```json
[]
```
