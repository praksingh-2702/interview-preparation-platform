import React, { useEffect, useMemo, useRef, useState } from 'react';
import './Landing.css';

/*
 * Landing page for logged-out visitors. The hero is a small working copy of the tracker:
 * tick a sample row and today's heatmap square, the streak and the points update, which is
 * FreakCode's whole loop in five seconds. Nothing here talks to the server except a wake-up ping.
 */

const NAME = 'FreakCode';
const ACCENT_FROM = 5; // "Code" in the brand blue, like <Brand />

const WEEKS = 20;
const DAYS = WEEKS * 7; // the last cell is today
const STREAK_BEFORE_TODAY = 6;
const POINTS_BEFORE_TODAY = 186;
const POINTS = { Easy: 1, Medium: 2, Hard: 3 };

const DEMO_ROWS = [
    { id: 'two-sum', title: 'Two Sum', section: 'DSA', difficulty: 'Easy' },
    { id: 'mutex', title: 'Mutex vs semaphore', section: 'OS', difficulty: 'Medium' },
    { id: 'tcp', title: 'TCP three-way handshake', section: 'CN', difficulty: 'Medium' },
    { id: 'merge-k', title: 'Merge k Sorted Lists', section: 'DSA', difficulty: 'Hard' },
];

const STEPS = [
    {
        title: 'Tick it off',
        text: 'Mark a problem Solved or a topic Read. Today’s square on your heatmap fills in.',
    },
    {
        title: 'Revise on time',
        text: 'Each tick comes back for revision after 1, 3, 7, 14, 30 and 60 days, so it sticks.',
    },
    {
        title: 'Climb the leaderboard',
        text: 'Easy, medium and hard ticks earn 1, 2 and 3 points. Keep your streak going to stay ahead.',
    },
];

const SECTIONS = [
    {
        name: 'DSA', count: '100 problems',
        text: 'The most-asked LeetCode problems, from arrays to dynamic programming, tagged by company.',
        samples: ['Two Sum', 'Trapping Rain Water', 'Merge k Sorted Lists'],
    },
    {
        name: 'OOPS', count: '39 topics',
        text: 'Classes to design patterns, each linked to a GeeksforGeeks article.',
        samples: ['Abstract class vs interface', 'Virtual functions', 'Singleton vs factory pattern'],
    },
    {
        name: 'OS', count: '44 topics',
        text: 'Processes, scheduling, synchronization, deadlocks and memory.',
        samples: ['Mutex vs semaphore', 'Banker’s algorithm', 'Paging vs segmentation'],
    },
    {
        name: 'CN', count: '38 topics',
        text: 'From the OSI model to TLS: the networking questions interviewers keep asking.',
        samples: ['TCP three-way handshake', 'Subnetting', 'What happens when you type a URL?'],
    },
];

/* A believable practice history, the same on every visit (seeded, not random). */
const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const HISTORY = (() => {
    const rand = seeded(2718);
    const levels = Array.from({ length: DAYS }, (_, i) => {
        const r = rand();
        const quiet = 0.62 - (i / DAYS) * 0.3; // gets more consistent over time
        if (r < quiet) return 0;
        if (r < quiet + 0.2) return 1;
        if (r < quiet + 0.3) return 2;
        if (r < 0.97) return 3;
        return 4;
    });
    for (let d = 1; d <= STREAK_BEFORE_TODAY; d += 1) {
        if (levels[DAYS - 1 - d] < 1) levels[DAYS - 1 - d] = 1 + (d % 2);
    }
    levels[DAYS - 2 - STREAK_BEFORE_TODAY] = 0; // the streak started after a day off
    levels[DAYS - 1] = 0; // today: nothing yet
    return levels;
})();
const todayLevel = (done) => (done === 0 ? 0 : Math.min(4, done + 1));

const prefersReducedMotion = () => {
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
        return false;
    }
};

// Render's free backend sleeps when idle and takes a while to wake. Pinging it while the visitor
// reads this page means it is usually awake by the time they sign up. /api/ping doesn't touch the
// database, so it doesn't use any of Neon's free compute hours.
const wakeBackend = () => {
    if (process.env.NODE_ENV === 'test' || typeof fetch !== 'function') return;
    const base = process.env.REACT_APP_API_URL || 'http://localhost:8080';
    try {
        fetch(`${base}/api/ping`, { mode: 'no-cors' }).catch(() => {});
    } catch {
        /* best effort only */
    }
};

const Flame = () => (
    <svg className="lp-flame" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8.6 1.2c.3 2.1-.7 3.3-1.7 4.5C5.8 7 4.7 8.3 4.7 10.3A3.4 3.4 0 0 0 8 13.8a3.6 3.6 0 0 0 3.6-3.7c0-1.6-.8-2.6-1.4-3.4-.2 1-.8 1.7-1.5 2 .5-2.3.3-4.9-.1-7.5Z" />
    </svg>
);

const DemoTracker = () => {
    const [done, setDone] = useState({});
    const [touched, setTouched] = useState(false);
    const [hint, setHint] = useState(false);
    const touchedRef = useRef(false);

    const doneRows = DEMO_ROWS.filter((r) => done[r.id]);
    const doneToday = doneRows.length;
    const points = POINTS_BEFORE_TODAY + doneRows.reduce((sum, r) => sum + POINTS[r.difficulty], 0);
    const streak = STREAK_BEFORE_TODAY + (doneToday > 0 ? 1 : 0);
    const levels = useMemo(() => {
        const copy = HISTORY.slice();
        copy[DAYS - 1] = todayLevel(doneToday);
        return copy;
    }, [doneToday]);

    // The one scripted moment: shortly after the page settles, the first row ticks itself,
    // then it's the visitor's turn. Skipped for reduced motion and in tests.
    useEffect(() => {
        if (process.env.NODE_ENV === 'test' || prefersReducedMotion()) return undefined;
        const t = setTimeout(() => {
            if (touchedRef.current) return;
            setDone({ 'two-sum': true });
            setHint(true);
        }, 2600);
        return () => clearTimeout(t);
    }, []);

    const toggle = (id) => {
        touchedRef.current = true;
        setTouched(true);
        setHint(false);
        setDone((d) => ({ ...d, [id]: !d[id] }));
    };

    return (
        <section className="lp-demo" aria-label="Try the tracker">
            <header className="lp-demo-head">
                <span className="lp-demo-title">Your progress</span>
                <span className={`lp-streak ${doneToday > 0 ? 'lp-streak-on' : ''}`} key={streak}>
                    <Flame /> {streak}-day streak
                </span>
            </header>

            <div className="lp-heatmap" aria-hidden="true">
                {levels.map((level, i) => (
                    <span
                        key={i === DAYS - 1 ? `today-${doneToday}` : i}
                        className={`lp-cell lp-l${level} ${i === DAYS - 1 ? 'lp-today' : ''}`}
                        style={{ '--w': Math.floor(i / 7) }}
                    />
                ))}
            </div>
            <div className="lp-legend" aria-hidden="true">
                <span>{WEEKS} weeks</span>
                <span className="lp-legend-scale">
                    Less <i className="lp-cell lp-l0" /><i className="lp-cell lp-l1" /><i className="lp-cell lp-l2" />
                    <i className="lp-cell lp-l3" /><i className="lp-cell lp-l4" /> More
                </span>
            </div>

            <ul className="lp-rows">
                {DEMO_ROWS.map((row) => (
                    <li key={row.id} className={`lp-row ${done[row.id] ? 'lp-row-done' : ''}`}>
                        <label className="lp-row-label">
                            <input type="checkbox" checked={!!done[row.id]} onChange={() => toggle(row.id)} />
                            <span className="lp-row-title">{row.title}</span>
                        </label>
                        <span className="lp-row-section">{row.section}</span>
                        <span className={`lp-row-diff lp-diff-${row.difficulty.toLowerCase()}`}>{row.difficulty}</span>
                    </li>
                ))}
            </ul>

            <footer className="lp-demo-foot">
                <span className="lp-stat"><strong key={`d${doneToday}`}>{doneToday}</strong> done today</span>
                <span className="lp-stat"><strong key={`p${points}`}>{points}</strong> points</span>
                <span className="lp-demo-note">
                    {hint && !touched ? 'Your turn: tick another one.' : 'Tick a row to try it. Nothing here is saved.'}
                </span>
            </footer>

            <p className="sr-only" aria-live="polite">
                {`${doneToday} done today, ${points} points, ${streak}-day streak.`}
            </p>
        </section>
    );
};

const Landing = ({ onGetStarted, onLogin }) => {
    useEffect(() => {
        wakeBackend();
    }, []);

    return (
        <div className="lp">
            <header className="lp-top">
                {/* The brand, revealed letter by letter; screen readers get the whole word. */}
                <span className="lp-wordmark" aria-label={NAME} role="img">
                    {NAME.split('').map((ch, i) => (
                        <span key={i} aria-hidden="true"
                              className={`lp-letter ${i >= ACCENT_FROM ? 'lp-letter-accent' : ''}`}
                              style={{ '--i': i }}>
                            {ch}
                        </span>
                    ))}
                </span>
                <button type="button" className="btn btn-ghost lp-top-login" onClick={onLogin}>Log in</button>
            </header>

            <main>
                <section className="lp-hero">
                    <div className="lp-hero-copy">
                        <h1 className="lp-h1">
                            <span className="lp-line" style={{ '--d': '0.35s' }}>See your placement</span>{' '}
                            <span className="lp-line" style={{ '--d': '0.5s' }}>prep add up.</span>
                        </h1>
                        <p className="lp-lede lp-in" style={{ '--d': '0.7s' }}>
                            100 hand-picked DSA problems and 121 core OOPS, OS and CN topics in one tracker.
                            Tick what you finish, revise it when it’s due, and watch your streak grow.
                        </p>
                        <div className="lp-actions lp-in" style={{ '--d': '0.85s' }}>
                            <button type="button" className="btn btn-primary lp-cta" onClick={onGetStarted}>
                                Create free account
                            </button>
                            <button type="button" className="btn btn-ghost lp-cta" onClick={onLogin}>
                                I already have an account
                            </button>
                        </div>
                        <p className="lp-fineprint lp-in" style={{ '--d': '1s' }}>
                            Free, no ads. Sign up with your email or Google.
                        </p>
                    </div>
                    <div className="lp-hero-demo lp-in" style={{ '--d': '0.9s' }}>
                        <DemoTracker />
                    </div>
                </section>

                <section className="lp-section" aria-labelledby="lp-how">
                    <h2 id="lp-how" className="lp-h2">How it works</h2>
                    <ol className="lp-steps">
                        {STEPS.map((s, i) => (
                            <li key={s.title} className="lp-step">
                                <span className="lp-step-n" aria-hidden="true">{i + 1}</span>
                                <h3 className="lp-step-title">{s.title}</h3>
                                <p className="lp-step-text">{s.text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className="lp-section" aria-labelledby="lp-inside">
                    <h2 id="lp-inside" className="lp-h2">What’s inside</h2>
                    <ul className="lp-inside">
                        {SECTIONS.map((s) => (
                            <li key={s.name} className="lp-inside-row">
                                <div className="lp-inside-name">
                                    <span className="lp-inside-label">{s.name}</span>
                                    <span className="lp-inside-count">{s.count}</span>
                                </div>
                                <p className="lp-inside-text">{s.text}</p>
                                <ul className="lp-samples" aria-label={`Examples from ${s.name}`}>
                                    {s.samples.map((t) => <li key={t}>{t}</li>)}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="lp-close" aria-labelledby="lp-close">
                    <h2 id="lp-close" className="lp-h2">Start with one problem today.</h2>
                    <p className="lp-close-text">Signing up takes a minute, and your first tick lights up your heatmap.</p>
                    <div className="lp-actions">
                        <button type="button" className="btn btn-primary lp-cta" onClick={onGetStarted}>
                            Create free account
                        </button>
                        <button type="button" className="btn btn-ghost lp-cta" onClick={onLogin}>
                            I already have an account
                        </button>
                    </div>
                </section>
            </main>

            <footer className="lp-footer">
                <a href="/privacy.html">Privacy Policy</a>
                <a href="/terms.html">Terms</a>
            </footer>
        </div>
    );
};

export default Landing;
