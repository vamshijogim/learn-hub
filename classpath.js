/* Class and career paths, shared by the study apps. Public facts only; no personal details.
   CLASSPATH.html(id) returns the page, CLASSPATH.open(id) shows it full screen, CLASSPATH.card(id) returns a small opener card.
   Ticks are saved only in this browser (key cp.v1). No network calls and no AI. */
(() => {
  'use strict';
  const UTD = 'https://catalog.utdallas.edu/2026-undergraduate/programs/ecs/mechanical-engineering/four-year';
  /* class row: [code, name, what you study, where it is used, lessons to watch] */
  const D = {};
  D.utdme = {
    t: 'UTD Mechanical Engineering', sub: 'Your four years, class by class: what each one teaches, where it is used, and lessons you can watch now.',
    note: 'Classes come from the UT Dallas 2026 catalog, 127 credit hours. The catalog for your start year can differ, so confirm with your advisor at orientation. Classes in the major need a C- or better.', src: [['UTD four-year plan', UTD]],
    terms: [
      ['Freshman fall', '2027-08-16', '2027-12-20', [
        ['MATH 2417', 'Calculus I', 'Limits, derivatives, and how fast things change', 'Speed, fuel burn, cooling rates', ['eng-derivative-slope-at-a-point', 'eng-the-chain-rule']],
        ['CHEM 1311 / 1111', 'General Chemistry and lab', 'Atoms, bonds, reactions, careful measuring', 'Batteries, corrosion, fuels, plastics', []],
        ['ECS 1210', 'Foundations in Engineering and Computer Science I', 'Problem solving and tools engineers share', 'Every team project after this', ['eng-binary-numbers-and-logic-gates']],
        ['ECS 1100', 'Introduction to Engineering and Computer Science', 'How the college works and who can help', 'Knowing which office to ask saves weeks', []],
        ['RHET 1302', 'Writing', 'Building an argument and proving it', 'Lab reports, proposals, internship letters', []]]],
      ['Freshman spring', '2028-01-10', '2028-05-15', [
        ['MATH 2419', 'Calculus II', 'Integrals: adding up tiny pieces', 'Work, volume, distance from speed', ['eng-integral-adding-up-tiny-pieces']],
        ['PHYS 2325 / 2125', 'Mechanics and lab', 'Forces, motion, energy, momentum', 'Everything that moves', ['eng-newton-s-three-laws', 'eng-energy-conservation', 'eng-torque-and-levers']],
        ['MECH 1208', 'Introduction to Mechanical Engineering', 'What the field covers, first design work', 'Choosing the direction you like', ['eng-gears-trade-speed-for-torque']],
        ['ENGR 2300', 'Linear Algebra for Engineers', 'Many equations at once, matrices', 'Robotics, simulation, graphics', []],
        ['ECS 1220', 'Foundations in Engineering and Computer Science II', 'More shared tools and projects', 'Team design work', []]]],
      ['Sophomore fall', '2028-08-21', '2028-12-20', [
        ['MECH 2310', 'Statics', 'Forces on things that stand still', 'Bridges, frames, cranes', ['eng-statics-why-a-bridge-stands-still', 'eng-torque-and-levers']],
        ['MATH 2420', 'Differential Equations', 'Equations that describe change itself', 'Vibration, heat, control', ['eng-vibration-spring-and-mass']],
        ['PHYS 2326 / 2126', 'Electricity and Magnetism, and lab', 'Charge, circuits, magnetic force', 'Motors, sensors, charging', ['eng-ohm-s-law-and-a-simple-circuit']],
        ['MECH 3300', 'Applied Engineering Mathematics', 'The math the later classes lean on', 'Heat, flow and vibration models', []]]],
      ['Sophomore spring', '2029-01-10', '2029-05-15', [
        ['MECH 2320 / 2120', 'Mechanics of Materials and lab', 'How parts stretch, bend and break', 'Choosing thickness and material', ['eng-stress-and-strain']],
        ['MECH 2330', 'Dynamics', 'Forces on things that move', 'Suspension, engines, robots', ['eng-newton-s-three-laws', 'eng-energy-conservation']],
        ['MECH 3310', 'Thermodynamics', 'Turning heat into work, and the limits', 'Engines, power plants, air conditioning', ['eng-thermodynamics-heat-into-motion']],
        ['ENGR 3341', 'Probability Theory and Statistics', 'Reasoning with uncertainty', 'Quality control, reliability', []]]],
      ['Junior fall', '2029-08-20', '2029-12-20', [
        ['MECH 3315', 'Fluid Mechanics', 'How air and liquids push and flow', 'Wings, pipes, pumps, blood flow', ['eng-fluid-flow-in-a-pipe']],
        ['MECH 3350', 'Kinematics and Dynamics of Mechanical Systems', 'Linkages, cams and gears in motion', 'Robot arms, engines', ['eng-gears-trade-speed-for-torque']],
        ['MECH 3305 / 3105', 'Computer aided design', 'Building parts on screen before metal', 'The skill most internships ask for', []],
        ['ECS 2390', 'Professional and Technical Communication', 'Explaining hard things clearly', 'Reports, presentations, interviews', []]]],
      ['Junior spring', '2030-01-10', '2030-05-15', [
        ['MECH 3320', 'Heat Transfer', 'How heat moves and how to stop it', 'Laptop cooling, insulation, engines', ['eng-heat-transfer-through-a-wall']],
        ['MECH 3340', 'System Dynamics Modeling and Analysis', 'Predicting how a whole machine responds', 'Cars, drones, machines', ['eng-vibration-spring-and-mass', 'eng-feedback-loops-thermostat-cruise-control']],
        ['MECH 3351', 'Design of Mechanical Systems', 'Parts that last: shafts, bearings, bolts', 'Any product that must not fail', ['eng-stress-and-strain']],
        ['MECH 3115 / 3150', 'Fluids lab, and kinematics and dynamics lab', 'Measuring what the theory predicts', 'Test engineering', []]]],
      ['Senior fall', '2030-08-19', '2030-12-20', [
        ['MECH 4381', 'Senior Design I', 'A real project with a team and a sponsor', 'Your best interview story', []],
        ['MECH 4310 / 4110', 'Systems and Controls, and lab', 'Machines that correct themselves', 'Cruise control, autopilot, robots', ['eng-feedback-loops-thermostat-cruise-control']],
        ['MECH 3120', 'Heat transfer lab', 'Testing real heat flow', 'Thermal engineering', ['eng-heat-transfer-through-a-wall']],
        ['2 electives', 'You choose', 'Pick toward robotics, energy, medical devices or vehicles', 'Your direction after graduation', []]]],
      ['Senior spring', '2031-01-10', '2031-05-15', [
        ['MECH 4382', 'Senior Design II', 'Build it, test it, present it', 'Portfolio piece', []],
        ['Electives', 'Finish your direction', 'Fast Track lets strong students start master\u2019s classes early', 'Up to 15 graduate hours can count', []]]]],
    more: [
      ['Volunteer and club hours', 'Open to every student. Start in the first month.', [
        ['Join one build team', 'Dallas Formula Racing, Comet Solar Racing, Comet Robotics or RoboSub. Hands-on hours count more than a title.', 'https://engineering.utdallas.edu/engage/students/student-organization/'],
        ['Join one community', 'ASME, SWE or Women Mentoring Women in Engineering. Go to three meetings before you decide.', 'https://engineering.utdallas.edu/engage/students/student-organization/'],
        ['Ask one professor about research', 'Read one of their papers, then send five polite lines asking to visit the lab.', 'https://engineering.utdallas.edu/']]],
      ['On campus', 'Paid work needs work permission. Check with Dad first, before you apply or start.', [
        ['Lab assistant or grader', 'Usually after you did well in that class. Check with Dad first.', 'https://career.utdallas.edu/'],
        ['Campus jobs and the job board', 'Use your NetID on the Career Center job board (12twenty). Check with Dad first.', 'https://career.utdallas.edu/'],
        ['Resume review and mock interview', 'Free at the Career Center, no work permission needed.', 'https://career.utdallas.edu/']]],
      ['Off campus: internships', 'UTD internship credit needs a declared major, one semester at UTD, 24 or more hours and a GPA of 2.0 or higher. Request it in Orion before you start. Check with Dad first.', [
        ['Summer after freshman year', 'Apply from October for the few freshman programs. A club project is an equally good summer.', 'https://engineering.utdallas.edu/engage/career-services/internships'],
        ['Summer after sophomore year', 'Search: mechanical, manufacturing, quality, test or CAD intern.', 'https://engineering.utdallas.edu/engage/career-services/internships'],
        ['Summer after junior year', 'The one that most often turns into a job offer. Apply in the fall.', 'https://engineering.utdallas.edu/engage/career-services/internships']]],
      ['After college', 'First job titles to search for, and what each one does all day.', [
        ['Design engineer', 'Draws parts in CAD, tests them, fixes them.', 'https://www.bls.gov/ooh/architecture-and-engineering/mechanical-engineers.htm'],
        ['Manufacturing engineer', 'Makes the factory line faster, safer and cheaper.', 'https://www.bls.gov/ooh/architecture-and-engineering/industrial-engineers.htm'],
        ['Thermal or HVAC engineer', 'Keeps buildings, chips and cars at the right temperature.', 'https://www.bls.gov/ooh/architecture-and-engineering/mechanical-engineers.htm'],
        ['Robotics or controls engineer', 'Makes machines move and correct themselves.', 'https://www.bls.gov/ooh/architecture-and-engineering/mechanical-engineers.htm'],
        ['Medical device engineer', 'Builds pumps, implants and tools for hospitals.', 'https://www.bls.gov/ooh/architecture-and-engineering/biomedical-engineers.htm']]]]
  };
  D.fisdhealth = {
    t: 'Frisco ISD to medicine', sub: 'What each high school year is for, the lessons that match, and what you can join now.',
    note: 'Class names come from Frisco ISD pages. Which classes your school offers next year, and who can take them, is the counselor\u2019s call. Ask before course selection closes.', src: [['FISD programs of study', 'https://www.friscoisd.org/page/programs-of-study/'], ['FISD course offerings', 'https://www.friscoisd.org/page/secondary-course-offerings']],
    grades: true,
    terms: [
      ['9th grade: strong basics', 9, 0, [
        ['Science', 'Biology', 'Cells, genes, body systems', 'The base of every medical class', ['g9-inside-a-cell', 'g9-punnett-squares']],
        ['Math', 'Algebra', 'Equations, lines, graphs', 'Medicine doses, lab results', ['g9-solving-two-step-equations', 'g9-graphing-a-straight-line-y-mx-b', 'g9-ratios-and-percentages']],
        ['Math', 'Geometry', 'Shapes, angles, proof', 'Reading scans, building devices', ['g9-angles-in-a-triangle-add-to-180', 'g9-the-pythagorean-theorem', 'g9-area-and-perimeter']],
        ['Head start', 'Medical words', 'Word parts: cardio, itis, ology', 'You can start this today', ['med-medical-word-parts']]]],
      ['10th grade: first health classes', 10, 0, [
        ['Health', 'Medical Terminology', 'The language doctors and nurses use', 'FISD lists it with the BLS CPR certification', ['med-medical-word-parts']],
        ['Health', 'Health Science', 'Body systems, safety, patient care basics', 'Biology and Medical Terminology come first', ['med-how-the-heart-pumps', 'med-how-you-breathe']],
        ['Science', 'Chemistry', 'Atoms, reactions, careful measuring', 'Every medicine is chemistry', ['g9-ratios-and-percentages']]]],
      ['11th grade: see real care', 11, 0, [
        ['Health', 'Health Science Clinical', 'Clinical skills at the CTE Center', 'FISD lists medical assistant (CCMA) and nurse aide (CNA) certifications here', ['med-how-the-heart-pumps']],
        ['Science', 'Physics or advanced science', 'Forces, flow, energy', 'Blood pressure is physics', ['med-how-you-breathe']],
        ['Tests', 'PSAT, SAT, college visits', 'One practice test a month', 'Scholarships often use the score', []]]],
      ['12th grade: practice and apply', 12, 0, [
        ['Health', 'Practicum in Health Science', 'Working beside professionals', 'FISD lists patient care technician and CPR certifications here', []],
        ['Dual credit', 'Collin College health options', 'Medical scribe, pharmacy technician, EMT', 'College credit while in high school. Ask the counselor', []],
        ['Apply', 'College applications', 'Pre-med is a set of classes, not a major', 'Pick a major you enjoy', []]]]],
    more: [
      ['Volunteer hours', 'Write down the date, place and hours every time. Colleges ask.', [
        ['Food bank or library', 'Good first hours. Go with a parent or friend.', 'https://ntfb.org/'],
        ['Hospital junior volunteer', 'Medical City McKinney, Children\u2019s Health Plano and Texas Health run teen programs. Some ask you to be 16. Look from January; places fill early.', ''],
        ['HOSA at school', 'The student club for future health workers. Ask which teacher leads it.', 'https://hosa.org/']]],
      ['In school', 'Free and close to home.', [
        ['Shadow for a day', 'Ask the school nurse or your own doctor for one hour of questions.', ''],
        ['CPR class', 'A short class you can use for life. Schools and the Red Cross offer it.', 'https://www.redcross.org/take-a-class/cpr']]],
      ['Paid work', 'Not yet. Check with Dad first, always, before any paid job.', []],
      ['After college', 'Medicine has many doors.', [
        ['Doctor', 'College, then medical school, then residency. The longest road.', 'https://www.bls.gov/ooh/healthcare/physicians-and-surgeons.htm'],
        ['Physician assistant', 'College, then about two to three years of PA school.', 'https://www.bls.gov/ooh/healthcare/physician-assistants.htm'],
        ['Registered nurse', 'A nursing degree and a license exam.', 'https://www.bls.gov/ooh/healthcare/registered-nurses.htm'],
        ['Physical therapist', 'Helps people move again after injury.', 'https://www.bls.gov/ooh/healthcare/physical-therapists.htm'],
        ['Biomedical engineer', 'Builds the tools doctors use.', 'https://www.bls.gov/ooh/architecture-and-engineering/biomedical-engineers.htm']]]]
  };
  D.ulta = {
    t: 'Program manager guide: Ulta Beauty', sub: 'The business, the calendar, the first 90 days, and how to be firm and still be the partner they keep.',
    note: 'Company facts come from Ulta Beauty\u2019s own public filings and website, read in December 2026. Their real project plan, freeze dates and names are confidential: get those from the client. Everything marked as advice is general practice.',
    src: [['Annual report, fiscal 2025', 'https://www.ulta.com/investor/sec-filings/all-sec-filings/content/0001104659-26-035243/0001104659-26-035243.pdf'], ['Q3 fiscal 2026 results', 'https://www.ulta.com/investor/news-events/press-releases/detail/239/ulta-beauty-announces-third-quarter-fiscal-2026-results-and'], ['Leadership team', 'https://www.ulta.com/investor/company-information/leadership-team']],
    stats: [['$12.39B', 'net sales, fiscal 2025, up 9.7%'], ['1,505', 'US stores, about 10,000 sq ft each'], ['46M+', 'loyalty members, about 95% of sales'], ['~30,000', 'products from about 600 brands']],
    mix: [['Cosmetics', 38], ['Skincare and wellness', 24], ['Haircare', 19], ['Fragrance', 13], ['Services', 4], ['Other', 2]],
    more: [
      ['The business in plain words', 'Know these before the first meeting.', [
        ['Loyalty is the engine', 'Nearly every sale carries a member number. Anything that breaks member lookup, points or offers is a top-severity issue.'],
        ['Store first, but both is better', '73% of members shop only in stores. Guests who shop both ways spend more than three times as much. Store and online stock must agree.'],
        ['Stores also ship', 'More than 1,000 stores ship online orders. A stock error in a store is also an online problem.'],
        ['Few suppliers matter a lot', 'The top ten brand partners are about half of sales. A late launch for one of them reaches executives the same day.'],
        ['How goods move', 'Four regional distribution centers (Pennsylvania, Dallas, Fresno, Indiana), two market fulfillment centers and one fast fulfillment center.'],
        ['Strategy words to use', 'Ulta Beauty Unleashed: drive core growth, scale new businesses, align the foundation. Tie each milestone to one of the three.'],
        ['Who leads', 'CEO Kecia Steelman. CFO Chris DelOrefice. CTO Kelly Garcia, since August 2026. Supply chain Erik Lopez. Merchandising and digital Lauren Brindley. Stores Amiee Bayer-Thomas.']]],
      ['How their year runs', 'The fiscal year ends on the Saturday closest to January 31.', [
        ['November and December', 'The biggest weeks. Assume no production changes. Ask for the written freeze dates in week 1 (advice).'],
        ['January and February', 'Returns, stock count, year-end close, then Valentine\u2019s Day. Finance has no spare time.'],
        ['March and April', 'New fiscal year, new budgets. The best window for a large release (advice).'],
        ['May', 'Mother\u2019s Day is a peak. Avoid the two weeks before it (advice).'],
        ['June to September', 'The main build and test window. Aim to be live and stable by the end of September (advice).'],
        ['October', 'Hypercare only, holiday readiness, volume test proof (advice).']]],
      ['SAP subjects to refresh', 'What is different in retail compared with order-to-cash and direct store delivery.', [
        ['Article master and listing', 'Generic articles with variants (shade, size). An article must be listed to a site before it can be sold, ordered or received there.'],
        ['Sites', 'Every store and distribution center is a site. A new store is a master data project with a date.'],
        ['Point of sale to SAP', 'Sales arrive as files or messages, are checked, then post goods issue and revenue. Unposted sales mean wrong stock tomorrow morning.'],
        ['Allocation and replenishment', 'Allocation pushes launches to stores. Replenishment pulls everyday items. Know which one owns each problem.'],
        ['Promotions and price', 'A price must be the same at the register, online and in the app at the same minute. Test the change-over, not only the price.'],
        ['Stock accuracy', 'Testers, damage, theft and salon use all reduce stock. Agree the reason codes early.'],
        ['Marketplace and partners', 'Goods sold by partners are not Ulta\u2019s stock, but the guest does not know that. Returns and settlement need their own design.']]],
      ['First week', 'Listen more than you talk. Write everything down.', [
        ['Read the contract yourself', 'Scope, milestones, acceptance rules, change process, penalties. Mark five risks.'],
        ['Meet the sponsor alone for 30 minutes', 'Ask: what must be true in six months for you to call this a success? What went wrong last time?'],
        ['Get four lists', 'Open risks, open issues, open decisions, open changes. If one does not exist, that is your first finding.'],
        ['Meet every lead one to one', 'Ask: what are you waiting for, what worries you, what would you stop doing?'],
        ['Publish the rhythm', 'Which meeting, which day, who attends, what it decides. Cancel anything that decides nothing.']]],
      ['Days 8 to 30: take control', 'By day 30 there is one plan and everybody uses it.', [
        ['One plan, one owner per line', 'Every task has one name, one date and one definition of done. Two names means no owner.'],
        ['Find the critical path', 'Know the ten tasks that move the end date. Look at those every day.'],
        ['Baseline it', 'Get the sponsor to approve the plan in writing. After this, a date moves only through a change request.'],
        ['One-page status', 'Green, amber, red with rules written down. Amber means there is a plan to recover. Red means you need a decision.'],
        ['Show one quick win', 'Fix one small thing that has annoyed the client for months.']]],
      ['Days 31 to 60: prove it', 'Deliver one milestone exactly as promised.', [
        ['Test with their data', 'Real articles, real stores, real volumes. Clean test data hides the problems that go live with you.'],
        ['Practice the cutover twice', 'Time every step. The second run must fit inside the window with spare time.'],
        ['Clear old decisions', 'No decision stays open more than five working days without going up one level.']]],
      ['Days 61 to 90: lead ahead', 'Move from running the project to shaping what comes next.', [
        ['Quarterly review with the sponsor', 'What was promised, what was delivered, what it changed in the business, what comes next.'],
        ['Holiday readiness plan', 'Volume test, support roster, stop and go rules, who can approve an emergency change.'],
        ['A list of ideas they can use', 'Three improvements with the business value of each. This is how the next phase starts.']]],
      ['Managing a new team', 'Firm about the work, kind to the person.', [
        ['Say the rules on day one', 'Dates are promises. Bad news is welcome the same day. Surprises are not. No work outside the plan.'],
        ['Ask for the date, then hold it', 'Let the owner give the date. A date they chose is one they will defend.'],
        ['Ten-minute daily check', 'What finished, what is next, what is stuck. Solve problems after, with only the people needed.'],
        ['Clean handover between time zones', 'Written before sign-off: done, not done, what the next person must do first.'],
        ['Praise in public, correct in private', 'Correct within a day, about the work, with one clear next step.'],
        ['Have a second person for each key role', 'Holidays and resignations are normal. Losing knowledge is a planning failure.']]],
      ['Being firm about deadlines', 'Words you can use as they are.', [
        ['When a date will be missed', '\u201cThank you for telling me today. What is the new date, what does it move, and what do you need from me to protect it?\u201d'],
        ['When it is missed twice', '\u201cThis is the second time. From today we look at it together at 9 every morning until it is done.\u201d'],
        ['When the client asks for more', '\u201cYes, we can do that. Here is what it costs and what it moves. Which do you prefer: later, or instead of something else?\u201d'],
        ['When the client is late', '\u201cWe need your decision by Thursday to keep the date. If it comes on Monday, go-live moves by one week. I will write that down for both of us.\u201d'],
        ['When you must say no', '\u201cI will not agree to a date I do not believe in. Here is the earliest date I can stand behind.\u201d']]],
      ['The long bond with the client', 'People renew with partners they trust, not only with those who deliver.', [
        ['Bad news first, from you', 'They should hear a problem from you, with a plan, before they hear it from anyone else.'],
        ['Visit a store and a distribution center', 'Ask to spend half a day in each. You will use what you see in every meeting.'],
        ['Know three people at each level', 'Sponsor, managers and the daily users. A relationship with one person ends when they leave.'],
        ['Make your client look good', 'Give them the slide, the number and the credit for their own meeting.'],
        ['Keep a promise list', 'Every small promise, with a date. Close it in writing. This is what they remember at renewal.']]],
      ['Plan template with exit gates', 'Do not enter the next phase until the gate is signed.', [
        ['Prepare: 4 to 6 weeks', 'Gate: scope, plan, team and governance approved.'],
        ['Explore: 8 to 12 weeks', 'Gate: every process shown in the system and every gap decided.'],
        ['Realize: 16 to 24 weeks', 'Gate: tested end to end with real data, no critical defects open.'],
        ['Deploy: 6 to 8 weeks', 'Gate: two rehearsals passed, users trained, go or no-go signed.'],
        ['Run: 4 to 8 weeks', 'Gate: stable for two month-end closes, support team has taken over.'],
        ['Check the lengths', 'These are typical ranges, not Ulta\u2019s plan. Replace them with the contract dates.']]]]
  };

  /* each part of the program manager guide has a spoken, moving lesson (concepts/pm-*.json, made by tools/pm_lessons.py), one step per line */
  const LESS = { 'The business in plain words': 'pm-business', 'How their year runs': 'pm-year', 'SAP subjects to refresh': 'pm-sap-retail', 'First week': 'pm-first-week', 'Days 8 to 30: take control': 'pm-days-8-30', 'Days 31 to 60: prove it': 'pm-days-31-60', 'Days 61 to 90: lead ahead': 'pm-days-61-90', 'Managing a new team': 'pm-team', 'Being firm about deadlines': 'pm-deadlines', 'The long bond with the client': 'pm-client-bond', 'Plan template with exit gates': 'pm-gates' };
  { const u = D.ulta, row = (g, n, link) => { const r = u.more[g][2].find(x => x[0] === n); if (r) r[2] = link; }; u.more[0][2].forEach(r => { r[2] = u.src[0][1]; }); row(0, 'Strategy words to use', u.src[1][1]); row(0, 'Who leads', u.src[2][1]); }
  const LBL = { [D.ulta.src[0][1]]: 'Annual report', [D.ulta.src[1][1]]: 'Latest results', [D.ulta.src[2][1]]: 'Leadership page' };

  const KEY = 'cp.v1', esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const set = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const link = (u, t) => /^https:\/\//.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t || LBL[u] || 'Official page')}</a>` : '';
  const NAMES = {}; let namesP;
  const base = (() => { const s = document.currentScript; return s ? new URL('.', s.src).href : 'https://vamshijogim.github.io/learn-hub/'; })();
  const names = () => namesP || (namesP = fetch(base + 'concepts/index.json').then(r => r.json()).then(j => { (j.items || j).forEach(x => { NAMES[x.id] = x.t || x.title; }); }).catch(() => { namesP = null; }));
  const canSee = () => !!(window.CX && window.CX.open);
  const pretty = id => NAMES[id] || id.replace(/^(eng|g9|med)-/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
  const today = () => new Date().toLocaleDateString('en-CA');
  const grade = () => { try { return +(window.KK && KK.classes && KK.classes().grade) || 0; } catch (e) { return 0; } };
  function when(d, t, i) {
    if (d.grades) { const g = grade(); return !g ? (i ? '' : 'now') : t[1] === g ? 'now' : t[1] === g + 1 ? 'next' : t[1] < g ? 'past' : ''; }
    const n = today(); if (n > t[2]) return 'past'; if (n >= t[1]) return 'now';
    return i === 0 || d.terms[i - 1][2] < n ? 'next' : '';
  }
  const TAG = { now: 'Now', next: 'Next', past: 'Done' };
  function css() {
    if (document.getElementById('cp-css')) return; const s = document.createElement('style'); s.id = 'cp-css';
    s.textContent = `.cp{--c:#1d1d1f;--m:#6e6e73;--l:rgba(120,120,130,.28);--b:#fff;--p:#f5f5f7;--a:#0066cc;color:var(--c);font-size:16px;line-height:1.5;text-align:left}
.cp.dk{--c:#f5f5f7;--m:#a1a1a6;--l:rgba(255,255,255,.14);--b:#1c1c1e;--p:#000;--a:#4aa8ff}
.cp.auto{--c:var(--ink,#1d1d1f);--m:var(--mut,#6e6e73);--l:var(--line,rgba(120,120,130,.28));--b:var(--card,#fff);--p:var(--bg,#f5f5f7);--a:var(--pri,#0066cc)}
.cp-in{animation:none}.cp *{box-sizing:border-box}.cp h2{font-size:26px;line-height:1.2;margin:0 0 6px;color:var(--c);letter-spacing:-.01em}.cp h3{font-size:19px;margin:28px 0 10px;color:var(--c)}.cp p{margin:0 0 10px;color:var(--m);max-width:70ch}
.cp a{color:var(--a);text-decoration:none;display:inline-block;padding:11px 0;margin-right:14px}
.cp details{background:var(--b);border:1px solid var(--l);border-radius:16px;margin:0 0 10px;overflow:hidden}.cp summary{list-style:none;cursor:pointer;padding:15px 16px;display:flex;gap:10px;align-items:center;font-weight:600;min-height:52px;color:var(--c)}.cp summary::-webkit-details-marker{display:none}.cp summary:after{content:"";width:8px;height:8px;border:solid var(--m);border-width:0 2px 2px 0;transform:rotate(45deg);margin-left:auto;transition:transform .2s;flex:none}.cp details[open]>summary:after{transform:rotate(-135deg)}
.cp .cp-n{font-weight:400;color:var(--m);font-size:14px;margin-left:auto}.cp .cp-n+*{margin-left:0}.cp summary .cp-n~i{display:none}.cp summary:has(.cp-n):after{margin-left:0}
.cp .cp-in{padding:0 16px 6px}.cp .cp-r{border-top:1px solid var(--l);padding:13px 0;display:flex;gap:12px}.cp .cp-r>div{min-width:0;flex:1}.cp .cp-r b{display:block;color:var(--c)}.cp .cp-r .s{color:var(--m);font-size:15px;display:block}
.cp .cp-r input{width:22px;height:22px;margin:2px 0 0;accent-color:var(--a);flex:none}.cp .cp-r.on b{opacity:.6}
.cp .cp-t{font-size:12px;font-weight:700;border-radius:99px;padding:3px 10px;background:var(--a);color:var(--b)}.cp .cp-t.past,.cp .cp-t.next{background:none;border:1px solid var(--l);color:var(--m)}
.cp button.cp-see{font:600 14px/1.2 inherit;font-family:inherit;border:1px solid var(--l);background:none;color:var(--a);border-radius:99px;padding:9px 14px;min-height:40px;margin:8px 8px 0 0;cursor:pointer;text-align:left}
.cp .cp-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0}.cp .cp-st div{background:var(--b);border:1px solid var(--l);border-radius:16px;padding:14px}.cp .cp-st b{display:block;font-size:24px;color:var(--c)}.cp .cp-st span{font-size:14px;color:var(--m)}
.cp .cp-m{background:var(--b);border:1px solid var(--l);border-radius:16px;padding:14px 16px;margin-bottom:10px}.cp .cp-m div{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr) 40px;gap:10px;align-items:center;font-size:15px;padding:5px 0}.cp .cp-m i{display:block;height:10px;border-radius:9px;background:var(--a);animation:cpg .8s cubic-bezier(.2,.8,.2,1) both;transform-origin:left}.cp .cp-m em{font-style:normal;text-align:right;color:var(--m)}@keyframes cpg{from{transform:scaleX(0)}}
.cp-o{position:fixed;inset:0;z-index:9990;overflow:auto;overscroll-behavior:contain;background:#f5f5f7}.cp-o.dk{background:#000}.cp-o .cp-w{max-width:860px;margin:0 auto;padding:calc(10px + env(safe-area-inset-top)) 18px calc(60px + env(safe-area-inset-bottom))}.cp-o .cp-h{position:sticky;top:0;display:flex;justify-content:flex-end;padding:6px 0;z-index:2}.cp-o .cp-x{border:0;border-radius:99px;min-height:44px;padding:0 20px;font:600 16px/1 system-ui,sans-serif;background:#3a3a3c;color:#fff;cursor:pointer}
.cp .cp-av{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px;align-items:center}.cp .cp-av .cp-see{margin:0;min-height:44px}.cp button.cp-go{font:600 15px/1.2 inherit;font-family:inherit;border:0;background:#0066cc;color:#fff;border-radius:99px;padding:0 18px;min-height:44px;cursor:pointer}
.cp button.cp-tt{font:inherit;font-weight:700;color:var(--a);background:none;border:0;padding:2px 0;text-align:left;cursor:pointer;min-height:44px}.cp .cp-tt i{font-style:normal;font-size:12px;margin-left:8px}.cp .cp-r.on .cp-tt{opacity:.7}.cp .cp-r{scroll-margin-top:120px}.cp summary::before{display:none!important}.cp .cp-r.now{background:color-mix(in srgb,var(--a) 12%,transparent);box-shadow:-10px 0 0 color-mix(in srgb,var(--a) 12%,transparent),10px 0 0 color-mix(in srgb,var(--a) 12%,transparent)}
.cp-ap{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom));z-index:9995;width:min(94vw,640px);background:#1d1d1f;color:#fff;border-radius:20px;padding:14px 16px;box-shadow:0 14px 44px rgba(0,0,0,.35);font:16px/1.45 system-ui,sans-serif}.cp-ap small{display:block;color:#c7c7cc;font-size:13px}.cp-ap b{display:block;font-size:17px}.cp-ap p{margin:4px 0 8px;color:#e5e5ea;max-height:5.8em;overflow:auto}.cp-ap .cp-aw i{display:block;height:4px;border-radius:4px;background:#48484a}.cp-ap u{display:block;height:100%;border-radius:4px;background:#4aa8ff;transition:width .4s}.cp-ab{display:flex;gap:8px;margin-top:10px}.cp-ab button{flex:1;min-height:46px;border:0;border-radius:12px;background:#3a3a3c;color:#fff;font-size:18px;cursor:pointer}@media(min-width:900px){.cp-ap{bottom:20px}}
@media (prefers-reduced-motion:reduce){.cp *{animation:none!important;transition:none!important}}`;
    document.head.append(s);
  }
  const tick = (id, k, on, body) => `<div class="cp-r${on ? ' on' : ''}"><input type="checkbox" data-cpk="${esc(id + '|' + k)}"${on ? ' checked' : ''} aria-label="Done: ${esc(k)}"><div>${body}</div></div>`;
  function html(id, theme) {
    const d = D[id]; if (!d) return ''; css(); names(); const S = get(), on = k => !!S[id + '|' + k], see = canSee(), talk = !!(window.CX && window.CX.speak);
    let h = `<div class="cp ${theme || 'auto'}" data-cp="${id}"><h2>${esc(d.t)}</h2><p>${esc(d.sub)}</p>${talk ? `<div class="cp-av"><button class="cp-go" data-cpa="${id}|all">▶ Listen to the whole guide</button></div>` : ''}`;
    if (d.stats) h += `<div class="cp-st">${d.stats.map(x => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>`;
    if (d.mix) h += `<h3>What they sell</h3><div class="cp-m">${d.mix.map(x => `<div><span>${esc(x[0])}</span><i style="width:${x[1] / d.mix[0][1] * 100}%"></i><em>${x[1]}%</em></div>`).join('')}</div>`;
    if (d.terms) {
      const W = d.terms.map((t, i) => when(d, t, i)), f = Math.max(0, W.findIndex(w => w === 'now' || w === 'next'));
      h += `<h3>${d.grades ? 'Year by year' : 'Semester by semester'}</h3>` + d.terms.map((t, i) => `<details${i === f ? ' open' : ''}><summary>${esc(t[0])}${W[i] ? ` <span class="cp-t ${W[i]}">${TAG[W[i]]}</span>` : ''}</summary><div class="cp-in">${t[3].map(c => `<div class="cp-r"><div><b>${esc(c[1])}</b><span class="s">${esc(c[0])}</span><span class="s">${esc(c[2])}. Why it matters: ${esc(c[3].charAt(0).toLowerCase() + c[3].slice(1))}.</span>${see ? c[4].map(x => `<button class="cp-see" data-cps="${x}">Watch: ${esc(pretty(x))}</button>`).join('') : ''}</div></div>`).join('')}</div></details>`).join('');
    }
    h += (d.terms ? `<h3>What you can join and apply for</h3>` : `<h3>Your playbook</h3>`) + d.more.map((g, i) => { const n = g[2].filter(x => on(x[0])).length; return `<details${!d.terms && i === 0 ? ' open' : ''}><summary>${esc(g[0])}<span class="cp-n">${g[2].length ? `${n} of ${g[2].length}` : ''}</span></summary><div class="cp-in"><p>${esc(g[1])}</p>${g[2].length ? `<div class="cp-av">${see && LESS[g[0]] ? `<button class="cp-go" data-cpl="${LESS[g[0]]}">▶ Watch and listen</button>` : ''}${talk ? `<button class="cp-see" data-cpa="${esc(id + '|' + i)}">▶ Audio only</button>` : ''}</div>` : ''}${g[2].map((x, k) => tick(id, x[0], on(x[0]), see && LESS[g[0]] ? `<button class="cp-tt" data-cpl="${LESS[g[0]]}" data-at="${k}">${esc(x[0])}<i aria-hidden="true">▶</i></button><span class="s">${esc(x[1])}</span>${link(x[2])}` : `<b>${esc(x[0])}</b><span class="s">${esc(x[1])}</span>${link(x[2])}`)).join('')}</div></details>`; }).join('');
    return h + `<h3>Where this comes from</h3><p>${esc(d.note)}</p>${d.src.map(x => link(x[1], x[0])).join('')}</div>`;
  }
  /* Audio only: reads the guide line by line in the recorded human voice, marks the line it is on, and can pause, go back and skip. */
  let AP = null;
  const lines = async (id, w) => { const out = [], L = D[id].more; for (let i = 0; i < L.length; i++) { if (w !== 'all' && +w !== i) continue; const g = L[i]; let c = null; if (LESS[g[0]] && id === 'ulta') try { c = await fetch(base + 'concepts/' + LESS[g[0]] + '.json').then(r => r.json()); } catch (e) {}
      g[2].forEach((x, k) => out.push({ sec: g[0], t: x[0], say: c && c.steps[k] ? c.steps[k].say : x[0] + '. ' + x[1], first: !k })); } return out; };
  function stopAudio() { if (!AP) return; const a = AP; AP = null; a.run++; clearTimeout(a.tm); CX.hush(); a.el.remove(); document.querySelectorAll('.cp-r.now').forEach(r => r.classList.remove('now')); }
  async function listen(id, w) {
    stopAudio(); const L = await lines(id, w); if (!L.length) return; css();
    const el = document.createElement('div'); el.className = 'cp-ap'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Audio player'); el.innerHTML = '<div class="cp-aw"><small></small><b></b><p aria-live="polite"></p><i><u></u></i></div><div class="cp-ab"><button data-x="b" aria-label="Back">⏮</button><button data-x="p" aria-label="Pause">⏸</button><button data-x="n" aria-label="Next">⏭</button><button data-x="x" aria-label="Close audio">✕</button></div>'; document.body.append(el);
    const a = AP = { el, i: 0, run: 0, on: true, tm: 0 }, q = s => el.querySelector(s);
    const go = k => { if (AP !== a) return; if (k >= L.length) { q('p').textContent = 'That is the end. Tap back to hear the last line again.'; a.on = false; a.i = L.length; q('[data-x=p]').textContent = '▶'; return; } a.i = Math.max(0, k); const x = L[a.i], me = ++a.run; clearTimeout(a.tm); q('small').textContent = x.sec + ', ' + (a.i + 1) + ' of ' + L.length; q('b').textContent = x.t; q('p').textContent = x.say; q('u').style.width = (a.i + 1) / L.length * 100 + '%';
      document.querySelectorAll('.cp-r.now').forEach(r => r.classList.remove('now')); const inp = [...document.querySelectorAll('[data-cpk]')].find(z => z.dataset.cpk === id + '|' + x.t); if (inp) { const d = inp.closest('details'), r = inp.closest('.cp-r'); if (d) d.open = true; r.classList.add('now'); r.scrollIntoView({ block: innerWidth < 900 ? 'start' : 'center', behavior: 'smooth' }); }
      CX.speak(x.say, () => { if (AP === a && a.run === me && a.on) a.tm = setTimeout(() => go(a.i + 1), 600); }); };
    el.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; const k = b.dataset.x; if (k === 'x') return stopAudio(); if (k === 'p') { a.on = !a.on; b.textContent = a.on ? '⏸' : '▶'; b.setAttribute('aria-label', a.on ? 'Pause' : 'Play'); if (a.on) go(a.i >= L.length ? 0 : a.i); else { a.run++; clearTimeout(a.tm); CX.hush(); } return; } a.on = true; q('[data-x=p]').textContent = '⏸'; go(k === 'n' ? a.i + 1 : a.i - 1); };
    go(0);
  }
  async function lesson(id, at) { stopAudio(); let c; try { c = await fetch(base + 'concepts/' + id + '.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) { return; } if (at != null) c._at = at; CX.open(c); }
  let O = null, back = null;
  function close() { if (!O) return; stopAudio(); O.remove(); O = null; document.documentElement.style.overflow = ''; if (back && back.isConnected) back.focus(); }
  async function open(id, theme) {
    if (!D[id]) return; css(); await names(); close(); back = document.activeElement;
    O = document.createElement('div'); O.className = 'cp-o ' + (theme || 'dk'); O.setAttribute('role', 'dialog'); O.setAttribute('aria-modal', 'true'); O.setAttribute('aria-label', D[id].t);
    O.innerHTML = `<div class="cp-w"><div class="cp-h"><button class="cp-x">Close</button></div>${html(id, theme || 'dk')}</div>`;
    document.body.append(O); document.documentElement.style.overflow = 'hidden'; O.querySelector('.cp-x').onclick = close; O.querySelector('.cp-x').focus();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && O && !document.querySelector('.cl')) close(); });
  document.addEventListener('change', e => { const k = e.target && e.target.dataset && e.target.dataset.cpk; if (!k) return; const S = get(); if (e.target.checked) S[k] = today(); else delete S[k]; set(S); e.target.closest('.cp-r').classList.toggle('on', e.target.checked); const D1 = e.target.closest('details'), n = D1 && D1.querySelector('.cp-n'); if (n) n.textContent = `${D1.querySelectorAll('[data-cpk]:checked').length} of ${D1.querySelectorAll('[data-cpk]').length}`; });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cps],[data-cpo],[data-cpl],[data-cpa]'); if (!b) return; if (b.dataset.cpl) return lesson(b.dataset.cpl, b.dataset.at == null ? null : +b.dataset.at); if (b.dataset.cpa) { const [i, w] = b.dataset.cpa.split('|'); return listen(i, w); } if (b.dataset.cps) { if (canSee()) CX.open(b.dataset.cps); } else open(b.dataset.cpo, b.dataset.cpt || 'dk'); });
  window.CLASSPATH = { html, open, close, ids: Object.keys(D), stopAudio, lines: () => Object.keys(D).filter(k => k !== 'ulta').flatMap(k => D[k].more.flatMap(g => g[2].map(x => x[0] + '. ' + x[1]))) };
})();
