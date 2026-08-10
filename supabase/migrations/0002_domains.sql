-- CESWE sub-domain taxonomy (test modules defined for CESWE Mastery).
-- Additional sub-domains can be created by an administrator from the Admin page.

insert into public.domains (code, name, description, sort_order) values
  ('management_concepts', 'Management Concepts', 'Organisation, leadership, motivation, planning and control theory applied to public administration.', 1),
  ('general_awareness', 'General Awareness', 'Philippine governance, current public-sector issues, and the legal framework of the civil service.', 2),
  ('data_interpretation', 'Data Interpretation', 'Reading and reasoning over tables, charts and quantitative administrative data.', 3),
  ('error_recognition', 'Error Recognition', 'Identification of grammar, usage and construction errors in executive communication.', 4),
  ('logical_reasoning', 'Logical Reasoning', 'Syllogisms, assumptions, inference and analytical elimination.', 5)
on conflict (code) do nothing;
