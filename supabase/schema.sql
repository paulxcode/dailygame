
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  goals text[] not null default '{}',
  onboarded boolean not null default false,
  xp_total int not null default 0 check (xp_total >= 0),
  current_streak int not null default 0 check (current_streak >= 0),
  longest_streak int not null default 0 check (longest_streak >= 0),
  last_completed_date date,
  reminder_time time,
  reminder_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists terms_accepted_at timestamptz;

create table if not exists public.task_library (
  id uuid primary key default gen_random_uuid(),
  goal_tag text not null,
  title text not null,
  size text not null check (size in ('small','medium','big')),
  xp int not null check (xp >= 0),
  unique (goal_tag, title)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  size text not null check (size in ('small','medium','big')),
  xp int not null check (xp >= 0),
  kind text not null check (kind in ('recurring','oneoff')),
  goal_tag text,
  due_date date,
  active boolean not null default true,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table if not exists public.completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null,
  completed_on date not null,
  xp_awarded int not null check (xp_awarded >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, task_id, completed_on),
  foreign key (user_id, task_id) references public.tasks(user_id, id) on delete cascade
);

alter table public.profiles enable row level security;
alter table public.task_library enable row level security;
alter table public.tasks enable row level security;
alter table public.completions enable row level security;

create index if not exists tasks_user_id_idx on public.tasks(user_id);
create index if not exists completions_user_id_idx on public.completions(user_id);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'tasks_title_len') then
    alter table public.tasks add constraint tasks_title_len check (char_length(title) between 1 and 200);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_display_name_len') then
    alter table public.profiles add constraint profiles_display_name_len check (char_length(display_name) <= 100);
  end if;
end $$;

grant select on public.task_library to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.completions to authenticated;

drop policy if exists "profiles self" on public.profiles;
create policy "profiles self" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "library read" on public.task_library;
create policy "library read" on public.task_library
  for select to authenticated using (true);

drop policy if exists "tasks self" on public.tasks;
create policy "tasks self" on public.tasks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "completions self" on public.completions;
create policy "completions self" on public.completions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

insert into public.task_library (goal_tag, title, size, xp) values
  ('job','Apply to 3 jobs','big',20),
  ('job','Tailor one CV or cover letter','medium',10),
  ('job','Message one recruiter on LinkedIn','small',5),
  ('job','Review saved job leads','small',5),
  ('job','Practice one interview question','small',5),
  ('job','Update a portfolio project','medium',10),
  ('job','Follow up on one application','small',5),
  ('job','Research one target company','small',5),
  ('job','Build one new portfolio feature','big',20),
  ('job','Attend a networking event or webinar','medium',10),
  ('fitness','30-minute workout','big',20),
  ('fitness','Hit 10,000 steps','medium',10),
  ('fitness','Stretch for 10 minutes','small',5),
  ('fitness','Drink 2L of water','small',5),
  ('fitness','Sleep 7+ hours','medium',10),
  ('fitness','Prepare a healthy meal','medium',10),
  ('fitness','Do 20 push-ups or a bodyweight set','small',5),
  ('fitness','Walk for 20 minutes','medium',10),
  ('fitness','Plan tomorrow''s meals','small',5),
  ('fitness','Go for a 20-minute run','medium',10),
  ('learning','Study for 45 minutes','big',20),
  ('learning','Read 20 pages','medium',10),
  ('learning','Review notes for 10 minutes','small',5),
  ('learning','Watch one tutorial','medium',10),
  ('learning','Solve one practice problem','small',5),
  ('learning','Write a short summary of what you learned','small',5),
  ('learning','Practice flashcards for 10 minutes','small',5),
  ('learning','Teach someone one concept you learned','medium',10),
  ('learning','Read one technical article','small',5),
  ('learning','Finish one lesson in a course','medium',10),
  ('mindfulness','Meditate for 10 minutes','small',5),
  ('mindfulness','Journal one page','medium',10),
  ('mindfulness','Take a 15-minute walk without phone','small',5),
  ('mindfulness','Digital sunset 1 hour before bed','medium',10),
  ('mindfulness','Write 3 things you are grateful for','small',5),
  ('mindfulness','Do a 5-minute breathing exercise','small',5),
  ('mindfulness','Do a 10-minute body scan','small',5),
  ('mindfulness','Take a 1-hour break from social media','small',5),
  ('mindfulness','Tidy one small area','small',5),
  ('mindfulness','Write down one worry and one next step','small',5),
  ('finance','Track today''s spending','small',5),
  ('finance','Make no unplanned purchase','medium',10),
  ('finance','Review your budget','medium',10),
  ('finance','Save a small amount today','small',5),
  ('finance','Cancel one unused subscription','medium',10),
  ('finance','Read one article about personal finance','small',5),
  ('finance','Check one bill or statement','small',5),
  ('finance','Move a small amount to savings','small',5),
  ('finance','Compare prices before a purchase','small',5),
  ('finance','Update your budget or net-worth sheet','medium',10),
  ('social','Reach out to one friend','small',5),
  ('social','Call a family member','small',5),
  ('social','Plan a meetup this week','medium',10),
  ('social','Reply to an unanswered message','small',5),
  ('social','Give someone a genuine compliment','small',5),
  ('social','Spend 30 minutes with someone you care about','big',20),
  ('social','Send a voice note to a friend','small',5),
  ('social','Ask someone how they are doing','small',5),
  ('social','Thank someone who helped you','small',5),
  ('social','Organize a small group activity','medium',10),
  ('general','Make your bed','small',5),
  ('general','Tidy your desk for 5 minutes','small',5),
  ('general','Plan tomorrow in 5 minutes','small',5),
  ('general','Do one thing you have been avoiding','medium',10),
  ('general','Take out the trash','small',5),
  ('general','Lay out tomorrow''s clothes','small',5),
  ('general','Clear 10 emails or notifications','small',5),
  ('general','Do a 10-minute reset of one room','medium',10)
on conflict (goal_tag, title) do nothing;


alter table public.profiles add column if not exists timezone text;
alter table public.profiles add column if not exists shields int not null default 0;
alter table public.profiles add column if not exists shield_week date;
alter table public.profiles add column if not exists streak_bridges date[] not null default '{}';

alter table public.task_library add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.task_library add column if not exists votes int not null default 0;
alter table public.task_library add column if not exists shared boolean not null default false;

alter table public.task_library enable row level security;
grant select, insert on public.task_library to authenticated;

drop policy if exists "library read" on public.task_library;
create policy "library read" on public.task_library
  for select to authenticated using (true);

drop policy if exists "library share own" on public.task_library;
create policy "library share own" on public.task_library
  for insert to authenticated with check (created_by = auth.uid() and shared);

create table if not exists public.library_votes (
  user_id uuid not null references auth.users(id) on delete cascade,
  library_id uuid not null references public.task_library(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, library_id)
);
alter table public.library_votes enable row level security;
grant select, insert, delete on public.library_votes to authenticated;

drop policy if exists "votes self" on public.library_votes;
create policy "votes self" on public.library_votes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);
alter table public.achievements enable row level security;
grant select, insert on public.achievements to authenticated;

drop policy if exists "achievements self" on public.achievements;
create policy "achievements self" on public.achievements
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.local_today(p_user uuid)
returns date
language sql stable security definer set search_path = public, pg_temp as $$
  select ((now() at time zone coalesce((select timezone from public.profiles where id = p_user), 'UTC')))::date
$$;

create or replace function public.recompute_streak(p_user uuid)
returns table(current_streak int, longest_streak int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
#variable_conflict use_column
declare
  d date;
  prev date := null;
  run int := 0;
  best int := 0;
  last_day date := null;
  today date := public.local_today(p_user);
begin
  for d in
    select day from (
      select distinct completed_on as day from public.completions where user_id = p_user
      union
      select unnest(coalesce((select streak_bridges from public.profiles where id = p_user), '{}'))
    ) s order by day
  loop
    if prev is not null and d = prev + 1 then
      run := run + 1;
    else
      run := 1;
    end if;
    if run > best then best := run; end if;
    prev := d;
    last_day := d;
  end loop;

  if last_day is null or last_day < today - 1 then
    run := 0;
  end if;

  return query select coalesce(run, 0), coalesce(best, 0);
end $$;

create or replace function public.complete_task(p_task_id uuid, p_bonus int default 0)
returns public.profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_task public.tasks;
  v_today date;
  v_bonus int := greatest(0, least(5, coalesce(p_bonus, 0)));
  v_streak record;
  v_profile public.profiles;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  select * into v_task from public.tasks
    where id = p_task_id and user_id = v_user and active;
  if not found then raise exception 'task not found'; end if;

  v_today := public.local_today(v_user);

  insert into public.completions (user_id, task_id, completed_on, xp_awarded)
  values (v_user, v_task.id, v_today, v_task.xp + v_bonus)
  on conflict (user_id, task_id, completed_on) do nothing;

  select * into v_streak from public.recompute_streak(v_user);

  update public.profiles set
    xp_total = (select coalesce(sum(xp_awarded), 0) from public.completions where user_id = v_user),
    current_streak = v_streak.current_streak,
    longest_streak = greatest(longest_streak, v_streak.longest_streak),
    last_completed_date = v_today
  where id = v_user
  returning * into v_profile;

  if v_task.kind = 'oneoff' then
    update public.tasks set completed_at = now() where id = v_task.id and user_id = v_user;
  end if;

  return v_profile;
end $$;

create or replace function public.uncomplete_task(p_task_id uuid)
returns public.profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_task public.tasks;
  v_today date;
  v_streak record;
  v_last date;
  v_profile public.profiles;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  select * into v_task from public.tasks where id = p_task_id and user_id = v_user;
  if not found then raise exception 'task not found'; end if;

  v_today := public.local_today(v_user);

  delete from public.completions
    where user_id = v_user and task_id = p_task_id and completed_on = v_today;

  if v_task.kind = 'oneoff' then
    update public.tasks set completed_at = null where id = v_task.id and user_id = v_user;
  end if;

  select * into v_streak from public.recompute_streak(v_user);
  select max(completed_on) into v_last from public.completions where user_id = v_user;

  update public.profiles set
    xp_total = (select coalesce(sum(xp_awarded), 0) from public.completions where user_id = v_user),
    current_streak = v_streak.current_streak,
    longest_streak = greatest(v_streak.longest_streak, 0),
    last_completed_date = v_last
  where id = v_user
  returning * into v_profile;

  return v_profile;
end $$;

create or replace function public.grant_weekly_shield()
returns public.profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_week date := date_trunc('week', now())::date;
  v_profile public.profiles;
begin
  if v_user is null then raise exception 'not authenticated'; end if;

  update public.profiles set
    shields = case when shield_week is distinct from v_week then least(3, shields + 1) else shields end,
    shield_week = case when shield_week is distinct from v_week then v_week else shield_week end
  where id = v_user
  returning * into v_profile;

  return v_profile;
end $$;

create or replace function public.use_shield()
returns public.profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_today date;
  v_profile public.profiles;
  v_streak record;
begin
  if v_user is null then raise exception 'not authenticated'; end if;
  v_today := public.local_today(v_user);

  select * into v_profile from public.profiles where id = v_user for update;
  if v_profile.shields <= 0 then raise exception 'no shields left'; end if;
  if v_profile.last_completed_date is not null and v_profile.last_completed_date >= v_today - 1 then
    raise exception 'streak is not at risk';
  end if;

  update public.profiles set
    shields = shields - 1,
    streak_bridges = array_append(streak_bridges, v_today - 1)
  where id = v_user
  returning * into v_profile;

  select * into v_streak from public.recompute_streak(v_user);

  update public.profiles set current_streak = v_streak.current_streak
  where id = v_user
  returning * into v_profile;

  return v_profile;
end $$;

create or replace function public.claim_achievements(p_ids text[])
returns setof public.achievements
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  insert into public.achievements (user_id, achievement_id)
  select auth.uid(), id from unnest(coalesce(p_ids, '{}')) as id
  on conflict do nothing;

  return query select * from public.achievements where user_id = auth.uid();
end $$;

create or replace function public.league_board()
returns table (cohort int, display_name text, week_xp int, is_me boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with me as (
    select id, coalesce(timezone, 'UTC') as tz from public.profiles where id = auth.uid()
  ),
  bounds as (
    select date_trunc('week', (now() at time zone (select tz from me)))::date as week_start,
           (select id from me) as my_id
  ),
  scored as (
    select p.id,
           coalesce(nullif(p.display_name, ''), 'PLAYER') as display_name,
           mod(hashtext(p.id::text || b.week_start::text), 40) as cohort,
           coalesce(sum(c.xp_awarded), 0)::int as week_xp
    from public.profiles p
    cross join bounds b
    left join public.completions c
      on c.user_id = p.id and c.completed_on >= b.week_start
    where p.onboarded
    group by p.id, p.display_name, b.week_start
  )
  select s.cohort, s.display_name, s.week_xp, s.id = b.my_id
  from scored s
  cross join bounds b
  where s.cohort = mod(hashtext(b.my_id::text || b.week_start::text), 40)
  order by s.week_xp desc, s.id
  limit 30
$$;

create or replace function public.vote_library(p_id uuid)
returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_votes int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  insert into public.library_votes (user_id, library_id)
  values (auth.uid(), p_id)
  on conflict do nothing;

  if found then
    update public.task_library set votes = votes + 1 where id = p_id returning votes into v_votes;
  else
    select votes into v_votes from public.task_library where id = p_id;
  end if;

  return coalesce(v_votes, 0);
end $$;

grant execute on function public.local_today(uuid) to authenticated;
grant execute on function public.recompute_streak(uuid) to authenticated;
grant execute on function public.complete_task(uuid, int) to authenticated;
grant execute on function public.uncomplete_task(uuid) to authenticated;
grant execute on function public.grant_weekly_shield() to authenticated;
grant execute on function public.use_shield() to authenticated;
grant execute on function public.claim_achievements(text[]) to authenticated;
grant execute on function public.league_board() to authenticated;
grant execute on function public.vote_library(uuid) to authenticated;


alter table public.task_library add column if not exists description text;
alter table public.tasks add column if not exists description text;

insert into public.task_library (goal_tag, title, size, xp, description) values
  ('job','Apply to 3 jobs','big',20,'Three applications. Quantity has a quality all its own.'),
  ('job','Tailor one CV or cover letter','medium',10,'Copy-paste is how you get ignored. Make this one sound like you.'),
  ('job','Message one recruiter on LinkedIn','small',5,'Worst case: silence. Best case: a job. The math is fine.'),
  ('job','Review saved job leads','small',5,'Your bookmarks are not a strategy yet. Sort them.'),
  ('job','Practice one interview question','small',5,'Say it out loud. Yes, out loud. The wall will not judge.'),
  ('job','Update a portfolio project','medium',10,'Make past-you look suspiciously competent.'),
  ('job','Follow up on one application','small',5,'Persistence reads as interest. Send the nudge.'),
  ('job','Research one target company','small',5,'Know them better than the person interviewing you.'),
  ('job','Build one new portfolio feature','big',20,'One feature shipped beats a redesign that never lands.'),
  ('job','Attend a networking event or webinar','medium',10,'Show up, say one thing, leave. That counts.'),
  ('job','Write down the job you actually want','small',5,'Vague goals get vague results. Get specific on paper.'),
  ('job','Ask one person how they got their job','small',5,'Everyone loves telling this story. Give them the chance.'),
  ('job','Rewrite your 90-second intro','medium',10,'Practise until it sounds like a conversation, not a confession.'),
  ('job','Apply somewhere slightly out of your league','medium',10,'The worst case is a polite no from a nicer office.'),
  ('job','Archive three dead applications','small',5,'A clean pipeline is a calm brain.'),
  ('job','List three skills the job needs that you already have','medium',10,'Turns out you are already halfway hired.'),
  ('fitness','30-minute workout','big',20,'Thirty minutes. You have scrolled longer than that today.'),
  ('fitness','Hit 10,000 steps','medium',10,'Walk like you are late for something that does not exist.'),
  ('fitness','Stretch for 10 minutes','small',5,'Your hamstrings have been filing complaints for weeks.'),
  ('fitness','Drink 2L of water','small',5,'Water: the cheat code nobody is selling you.'),
  ('fitness','Sleep 7+ hours','medium',10,'Sleep is a performance-enhancing drug. Legal and free.'),
  ('fitness','Prepare a healthy meal','medium',10,'Cook once, feel smug all day.'),
  ('fitness','Do 20 push-ups or a bodyweight set','small',5,'The floor is right there. Meet it.'),
  ('fitness','Walk for 20 minutes','medium',10,'Movement is a mood you can borrow.'),
  ('fitness','Plan tomorrow''s meals','small',5,'Tomorrow-you will be too hungry to make good decisions.'),
  ('fitness','Go for a 20-minute run','medium',10,'It will be awful for six minutes. Then it will not be.'),
  ('fitness','Take the stairs all day','small',5,'The lift is a liar. The stairs are honest.'),
  ('fitness','Hold a 60-second plank','small',5,'One minute of discomfort, then bragging rights.'),
  ('fitness','Get 10 minutes of daylight','small',5,'Sunlight is free medicine with no side effects.'),
  ('fitness','Stretch before bed','small',5,'Prevention is unglamorous and wildly underrated.'),
  ('fitness','Do 5 minutes of mobility work','small',5,'Your joints would like a quick word.'),
  ('learning','Study for 45 minutes','big',20,'Forty-five focused minutes beats four distracted hours.'),
  ('learning','Read 20 pages','medium',10,'Twenty pages a day is roughly a book a month. Give or take.'),
  ('learning','Review notes for 10 minutes','small',5,'Notes you never reread are just expensive typing.'),
  ('learning','Watch one tutorial','medium',10,'Watching is not learning. Do the thing straight after.'),
  ('learning','Solve one practice problem','small',5,'One problem teaches more than one podcast.'),
  ('learning','Write a short summary of what you learned','small',5,'If you can explain it, you know it.'),
  ('learning','Practice flashcards for 10 minutes','small',5,'Boring, effective, repeat. Pick two.'),
  ('learning','Teach someone one concept you learned','medium',10,'Teaching is the fastest way to find your own gaps.'),
  ('learning','Read one technical article','small',5,'Feed the curiosity gremlin something substantial.'),
  ('learning','Finish one lesson in a course','medium',10,'That course will not finish itself. Believe me, it tried.'),
  ('learning','Learn one keyboard shortcut per app','small',5,'Seconds saved daily, smugness forever.'),
  ('learning','Explain today''s topic in one sentence','small',5,'If it does not fit in a sentence, it is not in your head yet.'),
  ('learning','Break a big subject into 3 tiny questions','medium',10,'Small questions get answered. Big ones get avoided.'),
  ('learning','Revisit a topic you think you already know','medium',10,'Relearning is usually just upgrading.'),
  ('learning','Close 3 tabs you were never going to read','small',5,'Curiosity is lovely. Tab debt is not.'),
  ('mindfulness','Meditate for 10 minutes','small',5,'Sit. Breathe. Ignore the to-do list tapping on the glass.'),
  ('mindfulness','Journal one page','medium',10,'Write the messy version. Nobody is grading it.'),
  ('mindfulness','Take a 15-minute walk without phone','small',5,'Your phone will survive without you. Probably.'),
  ('mindfulness','Digital sunset 1 hour before bed','medium',10,'Give your brain an off-ramp before it crashes.'),
  ('mindfulness','Write 3 things you are grateful for','small',5,'They can be small. Especially the small ones.'),
  ('mindfulness','Do a 5-minute breathing exercise','small',5,'Free, portable, and impossible to overuse.'),
  ('mindfulness','Do a 10-minute body scan','small',5,'Turns out you have been clenching something this whole time.'),
  ('mindfulness','Take a 1-hour break from social media','small',5,'Log out. The algorithm will be fine without you.'),
  ('mindfulness','Tidy one small area','small',5,'One square metre. Conquer it.'),
  ('mindfulness','Write down one worry and one next step','small',5,'Worries shrink when they get a name and a plan.'),
  ('mindfulness','Sit with one boring feeling for 2 minutes','small',5,'You do not have to fix it. Just stop running from it.'),
  ('mindfulness','Notice three sounds around you','small',5,'The world has been making noise this whole time.'),
  ('mindfulness','Do one thing slowly on purpose','small',5,'Slow is a skill. Fast is usually just a habit.'),
  ('mindfulness','Say no to one thing today','medium',10,'Every yes spends time you will never get back.'),
  ('mindfulness','Put your phone in another room for 20 minutes','medium',10,'Out of sight, out of the dopamine loop.'),
  ('finance','Track today''s spending','small',5,'Money leaves quietly. Say hello to it.'),
  ('finance','Make no unplanned purchase','medium',10,'A day without impulse is a day you keep your money.'),
  ('finance','Review your budget','medium',10,'A budget is a plan, not a punishment.'),
  ('finance','Save a small amount today','small',5,'Small and boring compounds into large and lovely.'),
  ('finance','Cancel one unused subscription','medium',10,'You have paid for that app since spring. It has not noticed.'),
  ('finance','Read one article about personal finance','small',5,'Boring beats broke, every single time.'),
  ('finance','Check one bill or statement','small',5,'Found money is the best money. Go looking.'),
  ('finance','Move a small amount to savings','small',5,'Pay your future self first. They are patient, not free.'),
  ('finance','Compare prices before a purchase','small',5,'Five minutes of searching can pay you thirty percent.'),
  ('finance','Update your budget or net-worth sheet','medium',10,'Numbers you never look at are not tracking anything.'),
  ('finance','Name your top 3 money leaks','small',5,'Dry January, but for one recurring charge.'),
  ('finance','Set one spending rule and keep it','small',5,'Rules beat willpower. Willpower sleeps in.'),
  ('finance','Find a cheaper version of a routine purchase','small',5,'Same thing, less money. Rare magic.'),
  ('finance','Work out your real hourly rate','medium',10,'That impulse buy suddenly costs four hours of your life.'),
  ('finance','Read one page of your bank statement','small',5,'The scary part is always shorter than the dread.'),
  ('social','Reach out to one friend','small',5,'No agenda. Just hey.'),
  ('social','Call a family member','small',5,'They would rather hear your voice than see your meme.'),
  ('social','Plan a meetup this week','medium',10,'Plans in your head stay in your head.'),
  ('social','Reply to an unanswered message','small',5,'The awkward energy fades the second you hit send.'),
  ('social','Give someone a genuine compliment','small',5,'Specific praise lands. Generic praise evaporates.'),
  ('social','Spend 30 minutes with someone you care about','big',20,'Phone face down. Actual attention.'),
  ('social','Send a voice note to a friend','small',5,'Better than a paragraph, worse than a visit. Do it anyway.'),
  ('social','Ask someone how they are doing','small',5,'Then wait for the real answer.'),
  ('social','Thank someone who helped you','small',5,'Gratitude with a name attached hits harder.'),
  ('social','Organize a small group activity','medium',10,'Someone has to be the planner. Let it be you.'),
  ('social','Reconnect with someone you drifted from','medium',10,'You did not fight. You both just got busy.'),
  ('social','Listen for 5 minutes without giving advice','small',5,'Fix-it mode off. Presence on.'),
  ('social','Ask a second question before you answer','small',5,'Curiosity is a gift you can give for free.'),
  ('social','Introduce two people who should know each other','small',5,'Be the connector. Cheapest networking there is.'),
  ('social','Text someone you have been meaning to text','small',5,'The message you are avoiding takes eleven seconds.'),
  ('creative','Draw for 10 minutes','small',5,'Ugly drawing, extremely happy brain.'),
  ('creative','Write 100 words of anything','small',5,'The blank page loses to the first sentence.'),
  ('creative','Take 5 photos of one ordinary thing','small',5,'Boring object, five angles, suddenly a project.'),
  ('creative','Make a 30-second video','medium',10,'Bad is allowed. Missing is not.'),
  ('creative','Write one page by hand','medium',10,'Slower hands, stranger and better thoughts.'),
  ('creative','Sketch the idea you keep describing','small',5,'You will explain it forever until you draw it once.'),
  ('creative','Finish one unfinished creative project','big',20,'Finishing is a muscle. This is the rep.'),
  ('creative','Try a tool you have been avoiding','medium',10,'Ten minutes of clicking is how it stops being scary.'),
  ('creative','Write one deliberately terrible line','small',5,'Bad on purpose is a superpower. You can fix bad.'),
  ('creative','Remix something you made before','medium',10,'Old work plus new eyes equals free ideas.'),
  ('creative','Share one thing you made','medium',10,'Unshared work is a secret, not a practice.'),
  ('creative','Build for 15 minutes with no audience','small',5,'Make it for the joy, not the metrics.'),
  ('home','Clean one shelf','small',5,'One shelf. Not the house. One shelf.'),
  ('home','Throw away three things you do not need','small',5,'Three. Notice you will not miss them.'),
  ('home','Do the laundry','medium',10,'Heroic, unglamorous, done.'),
  ('home','Water the plants','small',5,'They die quietly. Check on them.'),
  ('home','Do the dishes before bed','small',5,'Future you wakes up to kindness.'),
  ('home','Vacuum one room','medium',10,'The floor under that pile does exist. Prove it.'),
  ('home','Change your bedsheets','medium',10,'First-night sheets are the best luxury you already own.'),
  ('home','Sort one drawer','small',5,'The junk drawer deserves better than this.'),
  ('home','Take out the recycling','small',5,'It is not recycling if it is sitting by the door.'),
  ('home','Fix or bin one broken thing','small',5,'Someday means never. Today means today.'),
  ('home','Pack tomorrow''s bag tonight','small',5,'Pack now, forget later, arrive calm.'),
  ('home','Open a window for 5 minutes','small',5,'Stale air swaps out surprisingly fast.'),
  ('service','Help someone without being asked','medium',10,'The best help never announces itself.'),
  ('service','Send someone a useful link','small',5,'Saw this, thought of you: high-tier friendship.'),
  ('service','Donate something you do not use','small',5,'One person''s clutter, one person''s lucky Tuesday.'),
  ('service','Write an honest review for a small business','small',5,'Owners read these. Help them out.'),
  ('service','Give directions to someone who looks lost','small',5,'Be the helpful one. It cascades.'),
  ('service','Check in on a neighbour','small',5,'Most people are quietly having a hard week.'),
  ('service','Leave a good tip','small',5,'Someone''s shift gets better for a couple of quid.'),
  ('service','Pick up two pieces of litter','small',5,'Two is enough. Do it anyway.'),
  ('service','Answer a beginner''s question','small',5,'You were that beginner. Remember how it felt.'),
  ('service','Share someone else''s work','small',5,'Amplify, do not compete. There is room.'),
  ('service','Bring the snacks','small',5,'Every group has a snack person. The group likes that person.'),
  ('service','Thank someone who will not expect it','small',5,'Baristas, cleaners, teachers: they never hear it enough.'),
  ('general','Make your bed','small',5,'One easy win before your brain wakes up properly.'),
  ('general','Tidy your desk for 5 minutes','small',5,'Clear desk, fewer mental tabs open.'),
  ('general','Plan tomorrow in 5 minutes','small',5,'Five minutes tonight buys a calmer morning.'),
  ('general','Do one thing you have been avoiding','medium',10,'It has been on the list for a fortnight. It is a ten-minute task.'),
  ('general','Take out the trash','small',5,'The bin will not take itself out.'),
  ('general','Lay out tomorrow''s clothes','small',5,'One decision moved off your morning plate.'),
  ('general','Clear 10 emails or notifications','small',5,'Ten at a time. Do not read the rest.'),
  ('general','Do a 10-minute reset of one room','medium',10,'One room, timer on, music loud.'),
  ('general','Put one thing back where it lives','small',5,'Ten seconds now saves ten minutes later.'),
  ('general','Fix the one annoying thing','small',5,'The wobbly handle has waited long enough.'),
  ('general','Write tomorrow''s single priority','small',5,'One priority. Not five. One.'),
  ('general','Do 5 minutes of admin you have been dreading','small',5,'It is always smaller than the dread.'),
  ('general','Clear the sink before bed','small',5,'Wake up to a solved problem.'),
  ('general','Take a before and after photo of one spot','small',5,'Proof makes invisible progress visible.')
on conflict (goal_tag, title) do update
  set description = excluded.description,
      size = excluded.size,
      xp = excluded.xp;


create or replace function public.delete_account()
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = auth.uid();
end $$;

grant execute on function public.delete_account() to authenticated;

create table if not exists public.challenges (
  seed text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (seed, user_id)
);

alter table public.challenges enable row level security;
grant select, insert, delete on public.challenges to authenticated;

drop policy if exists "challenges read" on public.challenges;
create policy "challenges read" on public.challenges
  for select to authenticated using (true);

drop policy if exists "challenges self" on public.challenges;
create policy "challenges self" on public.challenges
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.join_challenge(p_seed text)
returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_count int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_seed is null or length(p_seed) = 0 or length(p_seed) > 64 then
    raise exception 'invalid seed';
  end if;

  insert into public.challenges (seed, user_id) values (p_seed, auth.uid())
  on conflict do nothing;

  select count(*) into v_count from public.challenges where seed = p_seed;
  return v_count;
end $$;

grant execute on function public.join_challenge(text) to authenticated;

create or replace function public.challenge_board(p_seed text)
returns table (display_name text, day_xp int, done int, is_me boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with target as (
    select case
             when p_seed ~ '^dailyquest::[0-9]{4}-[0-9]{2}-[0-9]{2}$'
               then split_part(p_seed, '::', 2)::date
             else current_date
           end as day
  )
  select coalesce(nullif(p.display_name, ''), 'PLAYER') as display_name,
         coalesce(sum(c.xp_awarded), 0)::int as day_xp,
         count(c.id)::int as done,
         p.id = auth.uid() as is_me
  from public.challenges ch
  join public.profiles p on p.id = ch.user_id
  cross join target t
  left join public.completions c
    on c.user_id = ch.user_id and c.completed_on = t.day
  where ch.seed = p_seed
  group by p.id, p.display_name
  order by day_xp desc, display_name
$$;

grant execute on function public.challenge_board(text) to authenticated;


insert into public.task_library (goal_tag, title, size, xp, description) values
  ('student','Check the deadline calendar','small',5,'One glance. Then you can stop panicking about the thing you forgot.'),
  ('student','Email one professor or tutor','small',5,'They are not scary. They are people who read email slowly.'),
  ('student','Do 20 minutes of admin','medium',10,'Forms, enrolments, the portal nobody explains. Chip at it.'),
  ('student','Push one assignment forward','big',20,'Not finish it. Move it. Momentum counts as progress.'),
  ('student','Plan the week around your classes','medium',10,'Know where your hours go before they go.'),
  ('student','Attend one lecture with notes open','medium',10,'Physically there is half of it. Notes are the other half.'),
  ('student','Sort out one group project thing','small',5,'Somebody has to be the adult in the group chat. Wear the cape.'),
  ('student','Find one scholarship or bursary','medium',10,'Free money exists. It hides behind a form.'),
  ('study','Deep block: 45 minutes, phone away','big',20,'One block. Do not check anything. The internet will wait.'),
  ('study','Make 10 flashcards','small',5,'Ten cards is ten facts you keep forever.'),
  ('study','Test yourself instead of rereading','medium',10,'Rereading feels like learning. Testing actually is.'),
  ('study','Summarise one chapter in 5 bullets','small',5,'If it will not fit in five lines, it is not in your head yet.'),
  ('study','Clear the topic you keep dodging','medium',10,'It is only hard because you have been avoiding it.'),
  ('study','Set up tomorrow''s study block','small',5,'Pick the time, open the page, leave the chair ready.'),
  ('study','Explain one topic out loud','small',5,'The wall is a surprisingly strict examiner.'),
  ('study','Review yesterday''s notes','small',5,'Five minutes of review saves an hour of relearning.'),
  ('food','Cook one real meal','medium',10,'Something with a vegetable in it. That is the bar.'),
  ('food','Plan three meals for the week','small',5,'Deciding once beats deciding while hungry.'),
  ('food','Buy groceries from a list','medium',10,'A list is a budget with better manners.'),
  ('food','Eat one vegetable on purpose','small',5,'On purpose. Not as a garnish you ignored.'),
  ('food','Prep a snack so takeaway loses','small',5,'The 9pm you is a goblin. Leave them a better option.'),
  ('food','Try a recipe you have never made','big',20,'Worst case it is edible. Best case it is a new favourite.'),
  ('food','Drink a glass of water before eating','small',5,'Cheapest health upgrade on the menu.'),
  ('food','Use up what is about to go off','medium',10,'Fridge rescue mission. Zero waste, smug dinner.'),
  ('selfcare','Do your skin routine','small',5,'Wash, moisturise, done. Glow is a habit, not a purchase.'),
  ('selfcare','Wash and care for your hair','small',5,'Clean hair, clear head. Weirdly reliable combo.'),
  ('selfcare','Log your cycle and how you feel','small',5,'Patterns show up in the log long before they show up in your mood.'),
  ('selfcare','Take your vitamins or iron with water','small',5,'Tired-all-the-time has a few boring causes. Start there.'),
  ('selfcare','Wear the outfit that makes you feel good','small',5,'Not for anyone. For the mirror and the walk past it.'),
  ('selfcare','Full reset night','medium',10,'Shower, comfy clothes, early bed. Tomorrow-you says thanks.'),
  ('selfcare','Book the appointment you keep postponing','medium',10,'The dread lasts days. The booking takes four minutes.'),
  ('selfcare','Move your body gently for 10 minutes','small',5,'Stretch, dance, walk. Nothing that feels like punishment.')
on conflict (goal_tag, title) do update
  set description = excluded.description,
      size = excluded.size,
      xp = excluded.xp;
