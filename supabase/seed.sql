-- Seed data (questions + timers)
-- Run AFTER `supabase/schema.sql`.

-- Rounds timers
insert into public.round_timers (round_number, timer_minutes)
values
  (1, 25),
  (2, 25),
  (3, 25),
  (4, 25)
on conflict (round_number) do update
set timer_minutes = excluded.timer_minutes;

-- Questions
-- Note: `correct_answer` for type=text is stored as a JSON string array (matching legacy behavior).
insert into public.questions (round_number, question_text, type, options, correct_answer, marks)
values
  (
    1,
    '1. Most Frequent Demand Level

SELECT demand_level
FROM AI_Predictions
GROUP BY demand_level
ORDER BY COUNT(*) DESC
LIMIT 1;',
    'text',
    null,
    '["High","high"]',
    10
  ),
  (
    1,
    '2. Loyalty Level Generating Highest Revenue

SELECT c.loyalty_level
FROM Customers c
JOIN Orders o ON c.customer_id = o.customer_id
GROUP BY c.loyalty_level
ORDER BY SUM(o.total_amount) DESC
LIMIT 1;',
    'text',
    null,
    '["Platinum","platinum"]',
    10
  ),
  (
    2,
    'Logic Reconstruction

Problem Statement:
Arrange the following shuffled steps to form a complete algorithm that determines the minimum number of platforms required at a railway station so that no train has to wait.

Arrival[] and Departure[] times of trains are given.

Jumbled Process:
A. Initialize platforms_needed = 0 and max_platforms = 0
B. If next arrival time ≤ next departure time
C. Increment platforms_needed
D. Decrement platforms_needed
E. Sort arrival[] and departure[] arrays separately
F. Move arrival pointer forward
G. Move departure pointer forward
H. Update max_platforms = max(max_platforms, platforms_needed)
I. Start
J. While both pointers are within array length
K. Stop and print max_platforms
L. Initialize two pointers i = 0, j = 0

Write the correct sequence.',
    'text',
    null,
    '["IEALJBCHFDGK","I,E,A,L,J,B,C,H,F,D,G,K","I E A L J B C H F D G K"]',
    10
  ),
  (
    2,
    'DSA Problem - Question 2

What is the output of the following code snippet?

int main() {
    static int x = 0;
    if(x++ < 3) {
        printf("hi ");
        main();
    }
}',
    'mcq',
    '["hi","hihihi","hihihihi","Infinite \"hi\" until crash"]'::jsonb,
    'hihihi',
    10
  ),
  (
    3,
    '1. Identify the Scheduling Algorithm

A cloud-based data processing company operates a single high-performance server that handles client data analysis jobs. The server can execute only one job at a time.

The scheduling policy followed by the server has the following characteristics:
- At any moment, the job with the shortest remaining processing time is selected.
- If a new job arrives with a shorter remaining time than the currently running job, the running job is preempted.
- If two jobs have the same remaining time, the job that arrived earlier is selected.

What is the name of this scheduling algorithm?',
    'text',
    null,
    '["Shortest Remaining Time First","SRTF","shortest remaining time first","srtf"]',
    10
  ),
  (
    3,
    '2. Find the Average Waiting Time

Given the following jobs arriving at the server:

Job ID          | Arrival Time (ms) | Processing Time (ms)
----------------|-------------------|---------------------
Client Job 1    | 0                 | 7
Client Job 2    | 2                 | 4
Client Job 3    | 4                 | 1
Client Job 4    | 5                 | 4
Client Job 5    | 6                 | 2

Using Shortest Remaining Time First (SRTF) scheduling, calculate the Average Waiting Time for all five jobs.',
    'text',
    null,
    '["3.4","3.4ms","3.4 ms"]',
    10
  ),
  (
    3,
    '3. Find the Average Turnaround Time

Given the same job data:

Job ID          | Arrival Time (ms) | Processing Time (ms)
----------------|-------------------|---------------------
Client Job 1    | 0                 | 7
Client Job 2    | 2                 | 4
Client Job 3    | 4                 | 1
Client Job 4    | 5                 | 4
Client Job 5    | 6                 | 2

Using SRTF scheduling, calculate the Average Turnaround Time for all five jobs.',
    'text',
    null,
    '["7","7.0","7ms","7 ms","7 milliseconds"]',
    10
  ),
  (
    3,
    '4. Technical Name

A cloud server is using Shortest Remaining Time First (SRTF) to process incoming data requests. Throughout the day, thousands of tiny 1ms "status check" packets arrive every millisecond. Meanwhile, a single 10GB "system backup" task has been sitting in the queue for 24 hours without processing a single byte.

What is the technical name for the condition this backup task is experiencing?',
    'text',
    null,
    '["Starvation","starvation","Process Starvation","process starvation","Indefinite Blocking","indefinite blocking"]',
    10
  ),
  (
    4,
    'Question 1: Refer to Flowchart 1

Select suitable input and describe the final output of Flowchart 1 in textual format.',
    'text',
    null,
    '["Right Angle Triangle","right angle triangle","Right angle triangle"]',
    10
  ),
  (
    4,
    'Question 2: Refer to Flowchart 2

What is Flowchart 2 designed to determine?
Where N = 153',
    'text',
    null,
    '["Armstrong Number","armstrong number","Armstrong","armstrong","Narcissistic Number","narcissistic number"]',
    10
  );

