alter table people
  add column before_next_call jsonb not null default '[]'::jsonb;

alter table calls
  add column spin_situation smallint,
  add column spin_problem smallint,
  add column spin_implication smallint,
  add column spin_need_payoff smallint,
  add column spin_listen smallint,
  add column spin_adapt smallint,
  add column spin_overall smallint,
  add column improvements_draft jsonb,
  add column improvements_released jsonb,
  add column score_released text,
  add column spin_released jsonb;

alter table calls
  add constraint calls_spin_situation_check check (spin_situation is null or spin_situation between 1 and 10),
  add constraint calls_spin_problem_check check (spin_problem is null or spin_problem between 1 and 10),
  add constraint calls_spin_implication_check check (spin_implication is null or spin_implication between 1 and 10),
  add constraint calls_spin_need_payoff_check check (spin_need_payoff is null or spin_need_payoff between 1 and 10),
  add constraint calls_spin_listen_check check (spin_listen is null or spin_listen between 1 and 10),
  add constraint calls_spin_adapt_check check (spin_adapt is null or spin_adapt between 1 and 10),
  add constraint calls_spin_overall_check check (spin_overall is null or spin_overall between 1 and 10);

update calls
   set score_released = score
 where status = 'feedback_ready'
   and score is not null
   and score_released is null;
