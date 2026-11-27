// Static marketing copy. Prices, course text, photos, links and testimonials come from the admin panel (database).
export const DEFAULT_SITE = {
  settings: {
    brand_name: "Steph Trading Academy", founder_name: "Steph", founder_quote: "", logo: "", hero_image: "", about_image: "", band_image: "",
    color_bg: "#f6f1ea", color_ink: "#1b1917", color_accent: "#a8874f", color_dark: "#1b1917",
    instagram_url: "", tiktok_url: "", youtube_url: "", x_url: "", telegram_url: "", whatsapp: "", contact_email: "",
  },
  course: null, testimonials: [],
};
export const FALLBACK_COURSE = {
  title: "6 Weeks Forex Trading Training", price: 30000, early_bird_price: 30000, regular_price: 50000, promo_active: true, duration_weeks: 6,
  description: "A structured 6-week forex training programme: fundamentals, MT5, chart reading and risk management.", modules: [],
};
export const WEEKS = [
  ["Introduction to Forex Trading", "How the market works, who trades it and the key terms you need.", ["What is forex?", "Market structure", "Key terminology", "Trading sessions"]],
  ["Account Opening & Broker Setup", "Choose a broker and open your account with guided support.", ["Choosing a broker", "Opening your account", "Demo vs live accounts", "Funding basics"]],
  ["MT5 Installation & Setup", "Install MetaTrader 5 and get comfortable with the platform.", ["Installing MT5", "Platform tour", "Demo orders", "Customising charts"]],
  ["Currency Pairs & Market Movements", "Understand pairs, pips, spreads and what moves prices.", ["Majors, minors, exotics", "Pips, lots and spreads", "What moves currencies", "Reading market news"]],
  ["Technical Analysis & Chart Reading", "Read charts, spot structure and apply common analysis tools.", ["Candlesticks", "Support and resistance", "Trends and structure", "Indicators"]],
  ["Risk Management & Trading Psychology", "Protect your capital and build disciplined habits.", ["Position sizing", "Stop-loss planning", "Managing emotions", "Building a routine"]],
];
export const INCLUDES = ["Practical trading demonstrations", "Trading signals", "Account setup assistance", "PDF learning materials", "Telegram community access", "Ongoing support and guidance"];
export const FEATURES = [
  ["Video lessons", "Weekly lessons you can watch at your own pace."], ["Practical demonstrations", "See each concept applied on live charts."],
  ["PDF resources", "Downloadable guides for every week."], ["Trading signals", "Shared in the community for learning and practice."],
  ["Telegram community", "Learn alongside other students."], ["Student support", "Ask questions and get answers."],
  ["Account setup guidance", "Help opening and configuring your accounts."], ["Market guidance", "Context on what is moving the markets."],
];
export const STEPS = [["Enrol", "Secure your place in the programme."], ["Learn", "Work through the lessons, demonstrations and learning materials."],
  ["Practise", "Apply what you've learned while receiving guidance and market support."], ["Grow", "Continue developing your understanding of the financial markets."]];
export const FAQS = [
  ["Is this course suitable for beginners?", "Yes. The programme starts from the basics and builds week by week."],
  ["Do I need previous forex experience?", "No. No prior experience is required."],
  ["What platform will I use for trading?", "MetaTrader 5 (MT5). Week 3 walks you through installing and setting it up."],
  ["What is MT5?", "MetaTrader 5 is a widely used trading platform for charting, analysis and placing trades with a supported broker."],
  ["How do I receive the trading signals?", "Signals are shared in the student Telegram community. Access details are available in your student dashboard after enrolment."],
  ["How long is the programme?", "Six weeks, with one focus area per week."],
  ["How do I access the lessons?", "After your payment is verified, log in to the student portal to watch lessons, download PDFs and track your progress."],
  ["What payment methods are available?", "Card, bank transfer and USSD through Paystack, or a direct bank transfer confirmed by our team."],
  ["Is there a refund policy?", "Please read our Refund Policy before enrolling. [Owner: add your refund terms on the Refund Policy page.]"],
  ["Does the course guarantee profit?", "No. Trading involves risk and the academy does not guarantee profits. Lessons and signals are educational only."],
];
export const RISK = "Forex trading involves significant financial risk and may not be suitable for everyone. Educational content and trading signals are not guarantees of profit. Only trade with money you can afford to lose. Past performance does not guarantee future results. Steph Trading Academy provides education only and does not offer financial advice.";
export const LEGAL = {
  privacy: ["Privacy Policy", "[Placeholder] Add your Privacy Policy here: what you collect (name, email, payment references), how it is used, who it is shared with (such as Paystack) and how to request deletion. Have it reviewed by a legal professional."],
  terms: ["Terms & Conditions", "[Placeholder] Add your Terms & Conditions here."],
  refund: ["Refund Policy", "[Placeholder] Add your Refund Policy here."],
  risk: ["Risk Disclaimer", RISK],
};
