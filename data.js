/**
 * Groww Lakshya — Sample Persona, Ecosystem Data & Multilingual AI Knowledge Base
 */

window.GROWW_DATA = {
  persona: {
    name: 'Aarav Sharma',
    age: 23,
    city: 'Indore',
    role: 'Sales Executive',
    monthlyIncome: 35000,
    upiId: 'aarav.indore@okicici'
  },

  categories: [
    { id: 'bike', name: 'Bike', defaultName: 'Bike purchase', defaultPrice: 120000, defaultMonths: 24, defaultInflation: 5 },
    { id: 'car', name: 'Car', defaultName: 'First car downpayment', defaultPrice: 250000, defaultMonths: 36, defaultInflation: 5 },
    { id: 'laptop', name: 'Laptop', defaultName: 'Laptop upgrade', defaultPrice: 80000, defaultMonths: 12, defaultInflation: 6 },
    { id: 'travel', name: 'Travel', defaultName: 'Solo / family trip', defaultPrice: 65000, defaultMonths: 12, defaultInflation: 6 },
    { id: 'education', name: 'Education', defaultName: 'Professional certification', defaultPrice: 45000, defaultMonths: 10, defaultInflation: 5 },
    { id: 'other', name: 'Other', defaultName: 'Custom life goal', defaultPrice: 100000, defaultMonths: 18, defaultInflation: 5 }
  ],

  nlpExamples: [
    { label: 'English: Bike in 2 yrs', text: 'I want to buy a bike in two years.' },
    { label: 'Hinglish: 2 saal mein bike', text: '2 saal mein bike leni hai 1.2 lakh ki' },
    { label: 'Hindi: लैपटॉप', text: '12 महीने में लैपटॉप खरीदना है' },
    { label: 'Camera for side gig', text: 'Need an 80k camera in 18 months' }
  ],

  initialGoals: [
    {
      id: 'bike',
      title: 'Bike purchase',
      category: 'bike',
      status: 'Watch',
      todayPrice: 120000,
      targetAmount: 132300,
      savedAmount: 40000,
      monthlySip: 3000,
      totalMonths: 24,
      monthsLeft: 24,
      elapsedMonths: 0,
      inflationPct: 5,
      hasEmergencyFund: true,
      flexibleDeadline: true,
      selectedPlan: null,
      planApproved: false,
      locked: false,
      allocation: { equity: 0, debt: 100, savings: 0 },
      nextSipDate: '05 Jan 2027',
      m6Preview: {
        savedAmount: 62450,
        monthsLeft: 18,
        elapsedMonths: 6,
        monthlySip: 3450,
        aheadBy: 1150,
        lastSipDate: '05 Dec'
      }
    },
    {
      id: 'laptop',
      title: 'Laptop upgrade',
      category: 'laptop',
      status: 'On track',
      todayPrice: 82000,
      targetAmount: 88000,
      savedAmount: 44500,
      monthlySip: 4000,
      totalMonths: 18,
      monthsLeft: 11,
      elapsedMonths: 7,
      inflationPct: 5,
      hasEmergencyFund: true,
      flexibleDeadline: false,
      selectedPlan: 'A',
      planApproved: true,
      locked: false,
      allocation: { equity: 0, debt: 100, savings: 0 },
      nextSipDate: '05 Jan 2027'
    },
    {
      id: 'cert',
      title: 'Professional certification',
      category: 'education',
      status: 'Funded',
      todayPrice: 46000,
      targetAmount: 48000,
      savedAmount: 48000,
      monthlySip: 0,
      previousSip: 3000,
      totalMonths: 14,
      monthsLeft: 4,
      elapsedMonths: 10,
      inflationPct: 5,
      hasEmergencyFund: true,
      flexibleDeadline: false,
      selectedPlan: 'A',
      planApproved: true,
      locked: false,
      allocation: { equity: 0, debt: 75, savings: 25 },
      nextSipDate: 'Paused (Target met)'
    }
  ],

  stocksTab: {
    indices: [
      { name: 'NIFTY 50', value: '25,390.65', delta: '+110.25', up: true },
      { name: 'SENSEX', value: '82,519.08', delta: '+339.88', up: true }
    ],
    recentlyViewed: [
      { sym: 'TATASTEEL', label: 'TATA', bg: '#152A47', fg: '#4B9CFF', pct: '+0.09%', dir: 'up' },
      { sym: 'ALSTONE', label: 'ATIL', bg: '#301417', fg: '#EB5B3C', pct: '0.00%', dir: 'flat' },
      { sym: 'IRFC', label: 'IRFC', bg: '#4E1216', fg: '#FFFFFF', pct: '-0.32%', dir: 'down' },
      { sym: 'TTML', label: 'TTML', bg: '#152A47', fg: '#4B9CFF', pct: '-4.27%', dir: 'down' },
      { sym: 'PNB', label: 'PNB', bg: '#570F2D', fg: '#FFB648', pct: '+1.34%', dir: 'up' }
    ],
    popularBonds: [
      { name: "Keertana Finserv Limited Jun '28", code: 'KF', bg: '#451414', fg: '#FFBA49', yield: '12.00%', tenure: '17 months', rating: 'A-' },
      { name: "Navi Finserv Ltd. May '28", code: 'n', bg: '#2B1650', fg: '#00D09C', yield: '10.20%', tenure: '17 months', rating: 'A+' },
      { name: "Muthoot Fincorp Ltd. Sep '29", code: 'MF', bg: '#0E4899', fg: '#FFFFFF', yield: '9.10%', tenure: '32 months', rating: 'AA' },
      { name: "Adani Enterprises Ltd Dec '29", code: 'adani', bg: '#F2F4F8', fg: '#2C3345', yield: '8.80%', tenure: '35 months', rating: 'AA' }
    ]
  },

  mfTab: {
    recentFund: { name: 'HDFC Mid Cap Fund', code: 'H', bg: '#3A1216', fg: '#FFFFFF', ret: '+21.40% 3Y' },
    popularFunds: [
      { name: 'Invesco India Mid Cap Fund', code: 'INV', bg: '#0E24A8', fg: '#FFFFFF', ret: '+22.88%', period: '3Y' },
      { name: 'Invesco India Small Cap Fund', code: 'INV', bg: '#0E24A8', fg: '#FFFFFF', ret: '+20.76%', period: '3Y' },
      { name: 'Axis Multicap Fund', code: 'A', bg: '#5A1134', fg: '#FFFFFF', ret: '+17.82%', period: '3Y' },
      { name: 'ICICI Prudential Multi Asset Allocation Fund', code: 'i', bg: '#5B1A10', fg: '#FF9E44', ret: '+19.48%', period: '3Y' }
    ]
  },

  aiCopy: {
    en: {
      welcome: 'Hi Aarav! I am Lakshya (powered by GR-1). I explain goal calculations, trade-offs, and market shifts in plain words — and never move money without your consent.',
      prompts: [
        'Why 0% equity in Plan A?',
        'What if markets fall 15%?',
        'Should I lock my Certification goal?',
        'How is inflation factored in?'
      ]
    },
    hinglish: {
      welcome: 'Namaste Aarav! Main Lakshya hoon. Aapke goals ka math, risk aur market changes simple Hindi-English mein samjhata hoon — bina aapki permission ke koi paisa move nahi hota.',
      prompts: [
        'Plan A mein 0% equity kyun?',
        'Market 15% gira toh kya hoga?',
        'Certification goal lock karna chahiye?',
        'Bike price inflation kaise calculate hua?'
      ]
    },
    hi: {
      welcome: 'नमस्ते आरव! मैं लक्ष्य (GR-1 द्वारा संचालित) हूँ। मैं आपके लक्ष्य की गणना, जोखिम और बाज़ार के बदलाव सरल हिंदी में समझाता हूँ — आपकी अनुमति के बिना कोई पैसा नहीं कटता।',
      prompts: [
        'प्लान A में 0% इक्विटी क्यों है?',
        'बाज़ार 15% गिरा तो क्या होगा?',
        'सर्टिफिकेशन लक्ष्य लॉक करें?',
        'महंगाई कैसे जोड़ी गई है?'
      ]
    }
  }
};
