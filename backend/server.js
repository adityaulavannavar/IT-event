require('dotenv').config({ path: `${__dirname}/.env` });
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const os = require('os');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5000;

// Vercel/Netlify/etc sit behind a proxy; this enables correct `req.ip`.
app.set('trust proxy', 1);

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../frontend/public')));
app.use('/admin', express.static(path.join(__dirname, '../frontend/admin')));

// ========== SUPABASE (POSTGRES) ==========
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn(
    '[WARN] Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. ' +
      'API routes will fail until environment variables are set.'
  );
}

const supabase =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

// Fail fast for API routes if env vars are missing (helps avoid confusing runtime errors).
app.use('/api', (req, res, next) => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(500).json({
      success: false,
      message: 'Server misconfigured: missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY',
    });
  }
  next();
});

function getClientIp(req) {
  // With trust proxy enabled, req.ip is derived from X-Forwarded-For.
  return req.ip || (req.connection && req.connection.remoteAddress) || null;
}

function isUniqueViolation(err) {
  // PostgREST uses SQLSTATE codes; 23505 = unique_violation
  return !!err && (err.code === '23505' || err.details?.includes('already exists') || err.message?.includes('duplicate'));
}

function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

// Seed core data (questions + round timers) into Supabase if empty.
async function ensureSeedData() {
  if (!supabase) return;

  // Check if questions already exist
  const { data: existingQuestions, error: qErr } = await supabase
    .from('questions')
    .select('id')
    .limit(1);
  if (qErr) {
    console.error('Error checking questions seed state:', qErr);
    return;
  }

  if (!existingQuestions || existingQuestions.length === 0) {
    const seedQuestions = [
      // Round 1
      {
        id: 1,
        round_number: 1,
        question_text:
          '1. Most Frequent Demand Level\n\nSELECT demand_level\nFROM AI_Predictions\nGROUP BY demand_level\nORDER BY COUNT(*) DESC\nLIMIT 1;',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify(['High', 'high']),
        marks: 10,
      },
      {
        id: 2,
        round_number: 1,
        question_text:
          '2. Loyalty Level Generating Highest Revenue\n\nSELECT c.loyalty_level\nFROM Customers c\nJOIN Orders o ON c.customer_id = o.customer_id\nGROUP BY c.loyalty_level\nORDER BY SUM(o.total_amount) DESC\nLIMIT 1;',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify(['Platinum', 'platinum']),
        marks: 10,
      },
      // Round 2
      {
        id: 3,
        round_number: 2,
        question_text:
          'Logic Reconstruction\n\nProblem Statement:\nArrange the following shuffled steps to form a complete algorithm that determines the minimum number of platforms required at a railway station so that no train has to wait.\n\nArrival[] and Departure[] times of trains are given.\n\nJumbled Process:\nA. Initialize platforms_needed = 0 and max_platforms = 0\nB. If next arrival time \u2264 next departure time\nC. Increment platforms_needed\nD. Decrement platforms_needed\nE. Sort arrival[] and departure[] arrays separately\nF. Move arrival pointer forward\nG. Move departure pointer forward\nH. Update max_platforms = max(max_platforms, platforms_needed)\nI. Start\nJ. While both pointers are within array length\nK. Stop and print max_platforms\nL. Initialize two pointers i = 0, j = 0\n\nWrite the correct sequence.',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify([
          'IEALJBCHFDGK',
          'I,E,A,L,J,B,C,H,F,D,G,K',
          'I E A L J B C H F D G K',
        ]),
        marks: 10,
      },
      {
        id: 4,
        round_number: 2,
        question_text:
          'DSA Problem - Question 2\n\nWhat is the output of the following code snippet?\n\nint main() {\n    static int x = 0;\n    if(x++ < 3) {\n        printf("hi ");\n        main();\n    }\n}',
        type: 'mcq',
        options: ['hi', 'hihihi', 'hihihihi', 'Infinite "hi" until crash'],
        correct_answer: 'hihihi',
        marks: 10,
      },
      // Round 3
      {
        id: 5,
        round_number: 3,
        question_text:
          '1. Identify the Scheduling Algorithm\n\nA cloud-based data processing company operates a single high-performance server that handles client data analysis jobs. The server can execute only one job at a time.\n\nThe scheduling policy followed by the server has the following characteristics:\n- At any moment, the job with the shortest remaining processing time is selected.\n- If a new job arrives with a shorter remaining time than the currently running job, the running job is preempted.\n- If two jobs have the same remaining time, the job that arrived earlier is selected.\n\nWhat is the name of this scheduling algorithm?',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify([
          'Shortest Remaining Time First',
          'SRTF',
          'shortest remaining time first',
          'srtf',
        ]),
        marks: 10,
      },
      {
        id: 6,
        round_number: 3,
        question_text:
          '2. Find the Average Waiting Time\n\nGiven the following jobs arriving at the server:\n\nJob ID          | Arrival Time (ms) | Processing Time (ms)\n----------------|-------------------|---------------------\nClient Job 1    | 0                 | 7\nClient Job 2    | 2                 | 4\nClient Job 3    | 4                 | 1\nClient Job 4    | 5                 | 4\nClient Job 5    | 6                 | 2\n\nUsing Shortest Remaining Time First (SRTF) scheduling, calculate the Average Waiting Time for all five jobs.',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify(['3.4', '3.4ms', '3.4 ms']),
        marks: 10,
      },
      {
        id: 7,
        round_number: 3,
        question_text:
          '3. Find the Average Turnaround Time\n\nGiven the same job data:\n\nJob ID          | Arrival Time (ms) | Processing Time (ms)\n----------------|-------------------|---------------------\nClient Job 1    | 0                 | 7\nClient Job 2    | 2                 | 4\nClient Job 3    | 4                 | 1\nClient Job 4    | 5                 | 4\nClient Job 5    | 6                 | 2\n\nUsing SRTF scheduling, calculate the Average Turnaround Time for all five jobs.',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify(['7', '7.0', '7ms', '7 ms', '7 milliseconds']),
        marks: 10,
      },
      {
        id: 8,
        round_number: 3,
        question_text:
          '4. Technical Name\n\nA cloud server is using Shortest Remaining Time First (SRTF) to process incoming data requests. Throughout the day, thousands of tiny 1ms "status check" packets arrive every millisecond. Meanwhile, a single 10GB "system backup" task has been sitting in the queue for 24 hours without processing a single byte.\n\nWhat is the technical name for the condition this backup task is experiencing?',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify([
          'Starvation',
          'starvation',
          'Process Starvation',
          'process starvation',
          'Indefinite Blocking',
          'indefinite blocking',
        ]),
        marks: 10,
      },
      // Round 4
      {
        id: 9,
        round_number: 4,
        question_text:
          'Question 1: Refer to Flowchart 1\n\nSelect suitable input and describe the final output of Flowchart 1 in textual format.',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify([
          'Right Angle Triangle',
          'right angle triangle',
          'Right angle triangle',
        ]),
        marks: 10,
      },
      {
        id: 10,
        round_number: 4,
        question_text:
          'Question 2: Refer to Flowchart 2\n\nWhat is Flowchart 2 designed to determine?\nWhere N = 153',
        type: 'text',
        options: null,
        correct_answer: JSON.stringify([
          'Armstrong Number',
          'armstrong number',
          'Armstrong',
          'armstrong',
          'Narcissistic Number',
          'narcissistic number',
        ]),
        marks: 10,
      },
    ];

    const { error: seedErr } = await supabase.from('questions').upsert(seedQuestions, {
      onConflict: 'id',
    });
    if (seedErr) {
      console.error('Error seeding questions:', seedErr);
    } else {
      console.log('Seeded default questions for rounds 1-4 into Supabase.');
    }
  }

  // Ensure round timers exist
  const { data: existingTimers, error: tErr } = await supabase
    .from('round_timers')
    .select('round_number')
    .limit(1);
  if (tErr) {
    console.error('Error checking timers seed state:', tErr);
    return;
  }

  if (!existingTimers || existingTimers.length === 0) {
    const timers = [
      { round_number: 1, timer_minutes: 25 },
      { round_number: 2, timer_minutes: 25 },
      { round_number: 3, timer_minutes: 25 },
      { round_number: 4, timer_minutes: 25 },
    ];
    const { error: timersErr } = await supabase.from('round_timers').upsert(timers, {
      onConflict: 'round_number',
    });
    if (timersErr) {
      console.error('Error seeding round timers:', timersErr);
    } else {
      console.log('Seeded default round timers into Supabase.');
    }
  }
}

// Serve index.html for root path
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/public', 'index.html'));
});

// Helper function to normalize text for comparison
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

// Helper function to check answer
function checkAnswer(userAnswer, correctAnswerData, questionType) {
  if (questionType === 'mcq') {
    // Exact match for MCQ
    return userAnswer === correctAnswerData;
  } else if (questionType === 'text') {
    // Parse correct answers (can be array)
    let correctAnswers = [];
    try {
      correctAnswers = JSON.parse(correctAnswerData);
    } catch (e) {
      correctAnswers = [correctAnswerData];
    }

    // Normalize user answer
    const normalizedUserAnswer = normalizeText(userAnswer);

    // Check if matches any correct answer
    return correctAnswers.some(correctAns =>
      normalizeText(correctAns) === normalizedUserAnswer
    );
  }
  return false;
}

// API: Get team status (completed rounds)
app.get('/api/team-status', async (req, res) => {
  try {
    const teamName = req.query.teamName;
    if (!teamName || !teamName.trim()) {
      return res.status(400).json({ success: false, message: 'Team name is required' });
    }

    const trimmedName = teamName.trim();

    const { data: teamRow, error: teamErr } = await supabase
      .from('teams')
      .select('team_name')
      .eq('team_name', trimmedName)
      .maybeSingle();
    if (teamErr) throw teamErr;

    const { data: submissionRows, error: subErr } = await supabase
      .from('submissions')
      .select('round_number')
      .eq('team_name', trimmedName);
    if (subErr) throw subErr;

    const teamExists = !!teamRow;
    const completedRounds = (submissionRows || []).map(r => r.round_number);

    res.json({
      success: true,
      teamExists: teamExists,
      completedRounds: completedRounds
    });
  } catch (error) {
    console.error('Error checking team status:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API: Register team
app.post('/api/register-team', async (req, res) => {
  try {
    const { teamName } = req.body;
    const ipAddress = getClientIp(req);

    if (!teamName || !teamName.trim()) {
      return res.status(400).json({ success: false, message: 'Team name is required' });
    }

    const { error } = await supabase.from('teams').insert({
      team_name: teamName.trim(),
      ip_address: ipAddress,
    });
    if (error) {
      if (isUniqueViolation(error)) {
        return res.json({ success: true, message: 'Team already registered' });
      }
      throw error;
    }

    res.json({ success: true, message: 'Team registered successfully' });
  } catch (error) {
    console.error('Error registering team:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API: Get questions (without correct answers) - filtered by round
app.get('/api/questions', async (req, res) => {
  try {
    const roundNumber = parseInt(req.query.round) || 1;

    const { data: questionRows, error: qErr } = await supabase
      .from('questions')
      .select('id, question_text, type, options, marks')
      .eq('round_number', roundNumber)
      .order('id', { ascending: true });
    if (qErr) throw qErr;

    const { data: timerRow, error: tErr } = await supabase
      .from('round_timers')
      .select('timer_minutes')
      .eq('round_number', roundNumber)
      .maybeSingle();
    if (tErr) throw tErr;

    const questions = (questionRows || []).map(row => ({
      id: row.id,
      question: row.question_text,
      type: row.type,
      options: row.options ?? null,
      marks: row.marks,
    }));

    const timerMinutes = timerRow?.timer_minutes ? parseInt(timerRow.timer_minutes, 10) : 30;

    // Cache questions briefly at the CDN layer (safe: no user-specific data).
    res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');

    res.json({
      success: true,
      questions: questions,
      timerMinutes: timerMinutes,
      roundNumber: roundNumber
    });
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API: Submit answers
app.post('/api/submit', async (req, res) => {
  try {
    const { teamName, roundNumber, answers, timeTaken } = req.body;
    const ipAddress = getClientIp(req);

    // Validation
    if (!teamName || !teamName.trim()) {
      return res.status(400).json({ success: false, message: 'Team name is required' });
    }

    if (!roundNumber || roundNumber < 1 || roundNumber > 4) {
      return res.status(400).json({ success: false, message: 'Invalid round number' });
    }

    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ success: false, message: 'Invalid answers format' });
    }

    const trimmedTeamName = teamName.trim();

    // Fetch questions for THIS round (scoring must be round-scoped).
    const { data: questions, error: qErr } = await supabase
      .from('questions')
      .select('id, type, correct_answer, marks')
      .eq('round_number', roundNumber)
      .order('id', { ascending: true });
    if (qErr) throw qErr;

    // Calculate score
    let totalScore = 0;
    (questions || []).forEach(question => {
      const userAnswer = answers[question.id] ?? answers[String(question.id)];
      if (userAnswer && checkAnswer(userAnswer, question.correct_answer, question.type)) {
        totalScore += question.marks;
      }
    });

    // Save submission with current local timestamp and time taken
    const timeTakenSeconds = timeTaken || 0;
    const { error: insertErr } = await supabase.from('submissions').insert({
      team_name: trimmedTeamName,
      round_number: roundNumber,
      answers: answers,
      score: totalScore,
      ip_address: ipAddress,
      time_taken: parseInt(timeTakenSeconds, 10) || 0,
      // submitted_at uses DB default now()
    });
    if (insertErr) {
      if (isUniqueViolation(insertErr)) {
        return res
          .status(400)
          .json({ success: false, message: `This team has already submitted answers for Round ${roundNumber}` });
      }
      throw insertErr;
    }

    res.json({
      success: true,
      message: 'Submission successful!',
      score: totalScore
    });

  } catch (error) {
    console.error('Error submitting answers:', error);
    res.status(500).json({ success: false, message: 'Server error during submission: ' + error.message });
  }
});

// API: Admin - Get all submissions
app.get('/api/admin/submissions', async (req, res) => {
  try {
    const { data: submissionRows, error: sErr } = await supabase
      .from('submissions')
      .select('id, team_name, round_number, answers, score, submitted_at, ip_address, time_taken')
      .order('round_number', { ascending: true })
      .order('score', { ascending: false })
      .order('submitted_at', { ascending: true });
    if (sErr) throw sErr;

    const { data: teamRows, error: tErr } = await supabase
      .from('teams')
      .select('team_name, registered_at, ip_address')
      .order('registered_at', { ascending: true });
    if (tErr) throw tErr;

    const { data: questionRows, error: qErr } = await supabase
      .from('questions')
      .select('id, question_text, type, correct_answer, marks, round_number')
      .order('id', { ascending: true });
    if (qErr) throw qErr;

    const submissions = (submissionRows || []).map(row => ({
      id: row.id,
      teamName: row.team_name,
      roundNumber: row.round_number,
      answers: row.answers && typeof row.answers === 'object' ? row.answers : safeJsonParse(row.answers, {}),
      score: row.score,
      submittedAt: row.submitted_at,
      ipAddress: row.ip_address,
      timeTaken: row.time_taken || 0,
    }));

    const teams = (teamRows || []).map(row => ({
      teamName: row.team_name,
      registeredAt: row.registered_at,
      ipAddress: row.ip_address,
    }));

    const questions = (questionRows || []).map(row => ({
      id: row.id,
      question: row.question_text,
      type: row.type,
      correctAnswer: row.type === 'mcq' ? row.correct_answer : safeJsonParse(row.correct_answer, [row.correct_answer]),
      marks: row.marks,
      roundNumber: row.round_number,
    }));

    res.json({
      success: true,
      submissions: submissions,
      teams: teams,
      questions: questions
    });
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API: Admin - Update score manually
app.post('/api/admin/update-score', async (req, res) => {
  try {
    const { teamName, roundNumber, newScore } = req.body;

    if (!teamName || !roundNumber || newScore === undefined) {
      return res.status(400).json({ success: false, message: 'Team name, round number, and score are required' });
    }

    const { error } = await supabase
      .from('submissions')
      .update({ score: parseInt(newScore, 10) })
      .eq('team_name', teamName)
      .eq('round_number', parseInt(roundNumber, 10));
    if (error) throw error;

    res.json({ success: true, message: 'Score updated successfully' });
  } catch (error) {
    console.error('Error updating score:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// API: Admin - Delete team and all their submissions
app.post('/api/admin/delete-team', async (req, res) => {
  try {
    const { teamName } = req.body;

    if (!teamName || !teamName.trim()) {
      return res.status(400).json({ success: false, message: 'Team name is required' });
    }

    // Delete all submissions for this team
    const { error: delSubsErr } = await supabase.from('submissions').delete().eq('team_name', teamName.trim());
    if (delSubsErr) throw delSubsErr;
    // Delete team from teams table
    const { error: delTeamErr } = await supabase.from('teams').delete().eq('team_name', teamName.trim());
    if (delTeamErr) throw delTeamErr;

    res.json({ success: true, message: 'Team deleted successfully' });
  } catch (error) {
    console.error('Error deleting team:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get local IP address
function getLocalIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// Initialize database (seed) and start server when running locally
(async () => {
  try {
    await ensureSeedData();
  } catch (err) {
    console.error('Error during initial Supabase seeding:', err);
  }

  if (process.env.VERCEL !== '1') {
    app.listen(PORT, '0.0.0.0', () => {
      const localIp = getLocalIpAddress();
      console.log('\n========================================');
      console.log('🎯 COMPETITION ROUND SERVER STARTED');
      console.log('========================================');
      console.log(`\n📡 Server is running on port ${PORT}`);
      console.log(`\n🌐 Access URLs:`);
      console.log(`   Local:    http://localhost:${PORT}`);
      console.log(`   Network:  http://${localIp}:${PORT}`);
      console.log(`\n👥 TEAM ACCESS: Share this URL with teams:`);
      console.log(`   http://${localIp}:${PORT}`);
      console.log(`\n🔐 ADMIN PANEL:`);
      console.log(`   http://${localIp}:${PORT}/admin/admin.html`);
      console.log('\n========================================\n');
    });
  }
})();

// Export for Vercel serverless
module.exports = app;
