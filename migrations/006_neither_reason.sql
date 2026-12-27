alter table calls
  add column neither_reason text
    check (neither_reason is null or neither_reason in (
      'no_pain_found',
      'price',
      'timing',
      'no_decision_maker',
      'competitor',
      'other'
    )),
  add column neither_detail text;
