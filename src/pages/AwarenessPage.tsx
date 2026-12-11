import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { CoralSpecularButton } from '@/components/CoralSpecularButton';
import {
  fetchQuizAttempts,
  saveQuizAttempt,
  type QuizAttemptRecord,
} from '@/services/awarenessService';
import { formatShortDate } from '@/utils/riskFormatting';

interface ScamPlaybook {
  id: string;
  title: string;
  severity: 'Critical' | 'High' | 'Elevated';
  summary: string;
  howItWorks: string[];
  howToVerify: string[];
}

const SCAM_PLAYBOOKS: ScamPlaybook[] = [
  {
    id: 'upfront-fees',
    title: 'Registration, Training & Equipment Deposit Scams',
    severity: 'Critical',
    summary:
      'Scammers claim you are selected and demand a "refundable" INR 500–5,000 fee for onboarding, ID cards, training modules, or laptop shipping.',
    howItWorks: [
      'Sends a polished offer letter immediately after you fill a Google Form.',
      'Asks you to transfer money via UPI, personal QR code, or payment link before orientation.',
      'Blocks your number or disappears once payment is confirmed.',
    ],
    howToVerify: [
      'Legitimate employers cover onboarding, background checks, and equipment costs themselves.',
      'Search the company’s official careers portal independently to confirm the role exists.',
      'Never pay a fee to unlock a stipend or "activate" an internship portal.',
    ],
  },
  {
    id: 'impersonation',
    title: 'Corporate Impersonation & Lookalike Domains',
    severity: 'High',
    summary:
      'Fraudsters use free webmail (e.g. hr.infosys.careers@gmail.com) or lookalike domains (e.g. @tcs-onboarding-portal.info) to impersonate known brands.',
    howItWorks: [
      'Copies official company logos and executive signatures into a PDF offer letter.',
      'Contacts candidates from Gmail/Outlook or newly registered domains with hyphens or .info/.xyz TLDs.',
      'Relies on students not checking the sender’s actual domain.',
    ],
    howToVerify: [
      'Compare the recruiter email domain against the company’s genuine primary website.',
      'Use InternShield’s Company Verification Intelligence to check domain consistency.',
      'Message the listed hiring manager or official company page on LinkedIn before responding.',
    ],
  },
  {
    id: 'otp-banking',
    title: 'OTP, UPI PIN & Payroll Verification Phishing',
    severity: 'Critical',
    summary:
      'Attackers disguise account-takeover attempts as "stipend setup" or "bank KYC verification," asking for OTPs, CVVs, or net-banking logins.',
    howItWorks: [
      'Asks for a small test transaction or a 6-digit OTP sent to your phone to "link your salary account."',
      'Uses your OTP or UPI collect request to drain funds instead of crediting a stipend.',
    ],
    howToVerify: [
      'Employers only need a bank account number + IFSC/routing code AFTER formal hiring—never an OTP, PIN, or CVV.',
      'Never approve a UPI "Collect / Pay" request to receive money.',
    ],
  },
  {
    id: 'task-traps',
    title: 'WhatsApp / Telegram "Easy Tasks" & Commission Traps',
    severity: 'High',
    summary:
      'Unsolicited messages promise Rs 50,000–90,000/month for 1 hour of daily data entry, app reviews, or prepaid crypto/e-commerce tasks.',
    howItWorks: [
      'Pays a tiny initial amount (Rs 150–300) to build trust.',
      'Upgrades you to "VIP tasks" requiring you to deposit your own money first to unlock bigger payouts.',
    ],
    howToVerify: [
      'Real internships involve structured engineering, design, research, or business deliverables—not liking posts or prepaid tasks.',
      'Verify interview rounds, reporting manager details, and realistic market stipends.',
    ],
  },
];

const WARNING_COMPARISON = [
  {
    category: 'Recruiter Email',
    redFlag: 'Uses @gmail.com, @yahoo.com, or lookalike domains like @company-careers.xyz',
    greenFlag: 'Uses official corporate domain matching the company website (e.g., @company.com)',
  },
  {
    category: 'Selection Process',
    redFlag: 'Instant selection from a Google Form or WhatsApp message with zero interview',
    greenFlag: 'Includes technical/portfolio screening and live interview with named team members',
  },
  {
    category: 'Onboarding Costs',
    redFlag: 'Requests registration, certificate, training, or laptop security deposit fees',
    greenFlag: 'Zero fees charged to candidates at any point in the hiring or onboarding flow',
  },
  {
    category: 'Decision Timeline',
    redFlag: '"Offer expires in 2 hours—pay now to lock your batch"',
    greenFlag: 'Provides 3–7 business days to review the offer letter and ask questions',
  },
  {
    category: 'Role & Mentorship',
    redFlag: 'Generic "work from home easy tasks" with implausibly high hourly/monthly pay',
    greenFlag: 'Clear team, mentor, weekly schedule, project scope, and market-aligned stipend',
  },
];

interface QuizQuestion {
  id: string;
  scenario: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    scenario:
      'Email from hr.cloudscale@gmail.com: "Congratulations! You are selected directly without any interview for a Remote AI Intern role paying Rs 90,000/month. Pay Rs 1,499 portal fee within 3 hours."',
    question: 'Which combination of verified red flags appears in this message?',
    options: [
      'Only personal email',
      'Upfront fee, no assessment, implausible stipend, urgency pressure, and personal email',
      'None — Rs 1,499 is normal for enterprise portal setup',
      'Only urgency pressure',
    ],
    correctIndex: 1,
    explanation:
      'This message exhibits 5 distinct warning indicators: a personal Gmail domain, direct selection without an interview, an unusually high stipend, a 3-hour countdown, and an upfront portal fee.',
  },
  {
    id: 'q2',
    scenario:
      'A recruiter claiming to be from "Northstar Systems" (website: northstarsystems.com) emails you from careers@northstar-verify-onboarding.info.',
    question: 'What does a Domain Consistency check tell you here?',
    options: [
      'The domain is consistent because it includes the word "northstar"',
      'It is a domain mismatch — the email domain does not match northstarsystems.com and should be treated as potential impersonation',
      'It guarantees the offer is genuine',
      'Domain consistency only applies to phone numbers',
    ],
    correctIndex: 1,
    explanation:
      'Scammers frequently register lookalike domains containing a real company’s name plus words like "-verify", "-onboarding", or "-careers" on cheap TLDs like .info or .xyz.',
  },
  {
    id: 'q3',
    scenario:
      'After accepting an internship offer on WhatsApp, HR asks you to share the 6-digit OTP sent to your phone so they can "verify your bank account for stipend credit."',
    question: 'What is the safest immediate action?',
    options: [
      'Share the OTP because it is needed to receive money',
      'Share only the last 3 digits',
      'Never share the OTP, stop financial communication, and verify the employer independently',
      'Pay Rs 1 via UPI first to confirm the account',
    ],
    correctIndex: 2,
    explanation:
      'OTPs authorize outgoing transactions or account logins—never incoming salary credits. Any recruiter asking for an OTP or banking PIN is a critical security threat.',
  },
  {
    id: 'q4',
    scenario:
      'An offer letter states: "Following your two technical interviews with our Backend team, we offer a 12-week internship at INR 25,000/month. Reply to jobs@acmeengineering.com within 5 business days."',
    question: 'How should you interpret a Low Observed Risk score (0/100) on this letter?',
    options: [
      'It proves Acme Engineering is 100% legally registered and safe',
      'No predefined warning signs were detected in the text, but you should still verify the company and recruiter independently',
      'You can skip checking LinkedIn and the official website',
      'It means the stipend cannot be negotiated',
    ],
    correctIndex: 1,
    explanation:
      'Low Observed Risk means fewer predefined warning indicators appeared in the submitted text—it is never a guarantee of legitimacy. Always verify independently.',
  },
  {
    id: 'q5',
    scenario:
      'A Telegram group offers an internship certificate and Rs 40,000/month for "simple copy-paste tasks, 30 mins daily, no skills needed" if you buy a Rs 999 starter kit.',
    question: 'Why is this flagged under multiple InternShield indicators?',
    options: [
      'It combines an upfront kit fee, vague role description, and implausible compensation for minimal work',
      'Telegram offers are always illegal',
      'Certificate internships cannot be remote',
      'Only because it mentions copy-paste',
    ],
    correctIndex: 0,
    explanation:
      'Paying for a starter kit is an upfront fee (+25 pts), "simple copy-paste tasks" is a vague role (+5 pts), and Rs 40,000/month for 30 mins daily with no skills is an implausible stipend (+15 pts).',
  },
  {
    id: 'q6',
    scenario:
      'Before accepting an offer from a startup you found on a job board, you want to verify the company independently.',
    question: 'Which verification step is MOST reliable?',
    options: [
      'Clicking the WhatsApp invite link inside the offer PDF',
      'Searching for the company independently on a search engine, checking its official website/careers page, and contacting the recruiter via LinkedIn or official HR email',
      'Asking the same recruiter if they are legitimate',
      'Trusting the company logo on the PDF header',
    ],
    correctIndex: 1,
    explanation:
      'Always use independent channels (search engine, official careers portal, LinkedIn company employees, corporate registry) rather than links or phone numbers provided inside the suspicious message.',
  },
];

export function AwarenessPage() {
  const { user } = useAuth();
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<string>(SCAM_PLAYBOOKS[0].id);

  // Quiz state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [pastAttempts, setPastAttempts] = useState<QuizAttemptRecord[]>([]);

  useEffect(() => {
    fetchQuizAttempts(user?.id)
      .then(setPastAttempts)
      .catch(() => {
        // non-blocking
      });
  }, [user?.id]);

  const activePlaybook =
    SCAM_PLAYBOOKS.find((p) => p.id === selectedPlaybookId) ?? SCAM_PLAYBOOKS[0];

  const currentQuestion = QUIZ_QUESTIONS[currentIdx];
  const currentChoice = selectedAnswers[currentQuestion.id];
  const hasAnsweredCurrent = currentChoice !== undefined;

  const totalScore = QUIZ_QUESTIONS.reduce((acc, q) => {
    return acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  async function handleNextQuestion() {
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      setQuizCompleted(true);
      const saved = await saveQuizAttempt(
        'spot-the-scam-v1',
        totalScore,
        QUIZ_QUESTIONS.length,
        user?.id
      );
      setPastAttempts((prev) => [saved, ...prev].slice(0, 8));
    }
  }

  function handleRetakeQuiz() {
    setSelectedAnswers({});
    setCurrentIdx(0);
    setQuizCompleted(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Scam Awareness Centre
          </p>
          <h1 className="mt-1 font-heading text-3xl font-extrabold text-foreground sm:text-4xl">
            Learn to Spot Internship Scams Before You Reply
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            Explore real-world internship fraud patterns, compare red flags against standard hiring
            practices, and test your verification instincts with our interactive quiz.
          </p>
        </div>

        <CoralSpecularButton to="/analyze" size="sm" className="shrink-0">
          Analyze a Real Offer
          <ChevronRight className="h-4 w-4" />
        </CoralSpecularButton>
      </div>

      {/* Section 1: Educational Scam Playbooks */}
      <section className="mt-10" aria-labelledby="playbooks-heading">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 id="playbooks-heading" className="font-heading text-xl font-bold text-foreground">
            Common Internship Scam Playbooks
          </h2>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5" role="tablist" aria-label="Scam categories">
            {SCAM_PLAYBOOKS.map((playbook) => {
              const active = playbook.id === activePlaybook.id;
              return (
                <button
                  key={playbook.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedPlaybookId(playbook.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-foreground bg-surface shadow-sm'
                      : 'border-border bg-background/60 hover:border-foreground/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-foreground">
                      {playbook.title}
                    </span>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        playbook.severity === 'Critical'
                          ? 'bg-danger-soft text-danger'
                          : 'bg-warning-soft text-warning'
                      }`}
                    >
                      {playbook.severity}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-muted">{playbook.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="editorial-card p-6 sm:p-7 lg:col-span-7" role="tabpanel">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <h3 className="font-heading text-lg font-bold text-foreground">
                {activePlaybook.title}
              </h3>
              <span
                className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                  activePlaybook.severity === 'Critical'
                    ? 'border-danger/30 bg-danger-soft text-danger'
                    : 'border-warning/30 bg-warning-soft text-warning'
                }`}
              >
                {activePlaybook.severity} Risk Pattern
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted">{activePlaybook.summary}</p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-danger/25 bg-danger-soft/50 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-danger">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  How the Scam Operates
                </div>
                <ul className="mt-3 space-y-2">
                  {activePlaybook.howItWorks.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-foreground">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-success/25 bg-success-soft/50 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  How to Verify Safely
                </div>
                <ul className="mt-3 space-y-2">
                  {activePlaybook.howToVerify.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-foreground">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Warning Signs vs Legitimate Practice */}
      <section className="mt-12" aria-labelledby="red-green-heading">
        <h2 id="red-green-heading" className="font-heading text-xl font-bold text-foreground">
          Warning Signs vs. Legitimate Hiring Practices
        </h2>
        <p className="mt-1 text-xs text-muted">
          Quick reference checklist when reviewing any email, WhatsApp outreach, or offer PDF.
        </p>

        <div className="mt-4 editorial-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background text-xs font-bold uppercase tracking-wider text-muted">
                  <th scope="col" className="px-5 py-3.5">
                    Signal Area
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-danger">
                    Common Scam Red Flag
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-success">
                    Standard Legitimate Practice
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {WARNING_COMPARISON.map((row) => (
                  <tr key={row.category} className="hover:bg-background/50">
                    <th scope="row" className="whitespace-nowrap px-5 py-4 text-xs font-bold text-foreground">
                      {row.category}
                    </th>
                    <td className="px-5 py-4 text-xs leading-relaxed text-foreground">
                      <span className="inline-flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
                        <span>{row.redFlag}</span>
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs leading-relaxed text-muted">
                      <span className="inline-flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                        <span>{row.greenFlag}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 3: Interactive Spot-the-Scam Quiz */}
      <section className="mt-12 grid gap-6 lg:grid-cols-12" aria-labelledby="quiz-heading">
        <div className="editorial-card-strong p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-primary" aria-hidden="true" />
              <h2 id="quiz-heading" className="font-heading text-xl font-bold text-foreground">
                Interactive Spot-the-Scam Quiz
              </h2>
            </div>
            {!quizCompleted && (
              <span className="font-score text-xs font-bold text-muted tabular-nums">
                Question {currentIdx + 1} of {QUIZ_QUESTIONS.length}
              </span>
            )}
          </div>

          {quizCompleted ? (
            <div className="mt-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary-soft">
                <Award className="h-7 w-7 text-primary" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-heading text-2xl font-extrabold text-foreground">
                You scored {totalScore} / {QUIZ_QUESTIONS.length}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {totalScore >= 5
                  ? 'Great instincts! You caught the key payment, domain, and credential phishing traps.'
                  : 'Good practice run. Review the playbooks above and try again to sharpen your scam-detection skills.'}
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={handleRetakeQuiz} className="btn-outline px-5 py-2.5 text-xs">
                  <RotateCcw className="h-4 w-4" />
                  Retake Quiz
                </button>
                <Link to="/analyze" className="btn-coral px-5 py-2.5 text-xs">
                  Analyze an Internship Offer
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-5">
              {/* Progress Bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${((currentIdx + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
                />
              </div>

              <div className="mt-5 rounded-xl border border-border bg-background p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Scenario
                </p>
                <p className="mt-1.5 font-mono text-xs leading-relaxed text-foreground">
                  {currentQuestion.scenario}
                </p>
              </div>

              <h3 className="mt-5 font-heading text-base font-bold text-foreground">
                {currentQuestion.question}
              </h3>

              <div className="mt-4 space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = currentChoice === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  let btnClass =
                    'border-border bg-surface text-foreground hover:border-foreground';
                  if (hasAnsweredCurrent) {
                    if (isCorrect) {
                      btnClass = 'border-success bg-success-soft text-foreground font-semibold';
                    } else if (isSelected && !isCorrect) {
                      btnClass = 'border-danger bg-danger-soft text-danger';
                    } else {
                      btnClass = 'border-border bg-background text-muted opacity-75';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={hasAnsweredCurrent}
                      onClick={() =>
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: idx,
                        }))
                      }
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs leading-relaxed transition-colors ${btnClass}`}
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {hasAnsweredCurrent && (
                <div
                  role="status"
                  className={`mt-5 rounded-xl border p-4 text-xs leading-relaxed ${
                    currentChoice === currentQuestion.correctIndex
                      ? 'border-success/30 bg-success-soft text-foreground'
                      : 'border-warning/30 bg-warning-soft text-foreground'
                  }`}
                >
                  <p className="font-bold">
                    {currentChoice === currentQuestion.correctIndex
                      ? 'Correct!'
                      : 'Not quite — here is why:'}
                  </p>
                  <p className="mt-1 text-muted">{currentQuestion.explanation}</p>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleNextQuestion()}
                      className="btn-charcoal py-2 px-4 text-xs"
                    >
                      {currentIdx < QUIZ_QUESTIONS.length - 1 ? 'Next Question' : 'Finish Quiz'}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar: Quiz History & Golden Rules */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="editorial-card p-5">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="font-heading text-sm font-bold text-foreground">
                3-Step Golden Rule Before Accepting
              </h3>
            </div>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              <li>
                <strong className="text-foreground">1. Never pay to get hired:</strong> Walk away
                immediately if asked for registration, training, or kit deposits.
              </li>
              <li>
                <strong className="text-foreground">2. Verify the domain:</strong> Confirm the
                recruiter uses the exact corporate domain of the official website.
              </li>
              <li>
                <strong className="text-foreground">3. Protect credentials:</strong> Never share
                OTPs, UPI PINs, banking passwords, or CVVs.
              </li>
            </ol>
          </div>

          <div className="editorial-card p-5">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="font-heading text-sm font-bold text-foreground">
                Recent Quiz Attempts
              </h3>
            </div>
            {pastAttempts.length === 0 ? (
              <p className="mt-3 text-xs text-muted">
                Complete the quiz to record your scam-awareness score.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {pastAttempts.slice(0, 5).map((attempt) => (
                  <li
                    key={attempt.id}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <span className="font-score font-bold text-foreground tabular-nums">
                      {attempt.score} / {attempt.total_questions}
                    </span>
                    <span className="text-muted">{formatShortDate(attempt.completed_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
