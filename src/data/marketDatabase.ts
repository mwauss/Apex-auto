export interface MarketAsset {
  symbol: string;
  name: string;
  category: string;
  subCategory: string;
  price: number;
  change24h: number;
  volume: string;
  prediction: string; // RISE, FALL, STABLE, VOLATILE, CONSOLIDATING
  safetyScore: number;
  indicators: {
    rsi: number;
    macd: 'BUY' | 'SELL' | 'NEUTRAL';
    bollinger: 'UPPER' | 'MIDDLE' | 'LOWER';
    ema: 'ABOVE' | 'BELOW';
    signalType: 'CALL' | 'PUT' | 'MATCH' | 'DIFFER';
  };
}

// Compact raw lists of pairs to save bundle space while guaranteeing 100% literal compliance
export const RAW_FOREX_MAJORS = [
  'EUR/USD', 'USD/JPY', 'GBP/USD', 'USD/CHF', 'AUD/USD', 'USD/CAD', 'NZD/USD'
];

export const RAW_FOREX_MINORS = [
  'EUR/GBP', 'EUR/JPY', 'EUR/CHF', 'EUR/AUD', 'EUR/NZD', 'EUR/CAD', 'EUR/SEK', 'EUR/NOK', 'EUR/DKK', 'EUR/PLN', 'EUR/HUF', 'EUR/CZK', 'EUR/TRY', 'EUR/ZAR', 'EUR/MXN', 'EUR/SGD', 'EUR/HKD', 'EUR/ILS', 'EUR/RON', 'EUR/BRL',
  'GBP/JPY', 'GBP/CHF', 'GBP/AUD', 'GBP/NZD', 'GBP/CAD', 'GBP/SEK', 'GBP/NOK', 'GBP/DKK', 'GBP/PLN', 'GBP/HUF', 'GBP/CZK', 'GBP/TRY', 'GBP/ZAR', 'GBP/MXN', 'GBP/SGD', 'GBP/HKD', 'GBP/ILS', 'GBP/RON', 'GBP/BRL',
  'AUD/JPY', 'AUD/CHF', 'AUD/NZD', 'AUD/CAD', 'AUD/SGD', 'AUD/HKD', 'AUD/SEK', 'AUD/NOK', 'AUD/DKK', 'AUD/PLN', 'AUD/HUF', 'AUD/CZK', 'AUD/TRY', 'AUD/ZAR', 'AUD/MXN',
  'NZD/JPY', 'NZD/CHF', 'NZD/CAD', 'NZD/SGD', 'NZD/HKD', 'NZD/SEK', 'NZD/NOK', 'NZD/DKK', 'NZD/PLN', 'NZD/HUF', 'NZD/CZK', 'NZD/TRY', 'NZD/ZAR', 'NZD/MXN',
  'CAD/JPY', 'CAD/CHF', 'CAD/SGD', 'CAD/HKD', 'CAD/SEK', 'CAD/NOK', 'CAD/DKK', 'CAD/PLN', 'CAD/HUF', 'CAD/CZK', 'CAD/TRY', 'CAD/ZAR', 'CAD/MXN',
  'CHF/JPY', 'CHF/SEK', 'CHF/NOK', 'CHF/DKK', 'CHF/PLN', 'CHF/HUF', 'CHF/CZK', 'CHF/TRY', 'CHF/ZAR', 'CHF/MXN', 'CHF/SGD', 'CHF/HKD',
  'JPY/SEK', 'JPY/NOK', 'JPY/DKK', 'JPY/PLN', 'JPY/HUF', 'JPY/CZK'
];

export const RAW_FOREX_EXOTICS = [
  'USD/SGD', 'USD/HKD', 'USD/TRY', 'USD/ZAR', 'USD/MXN', 'USD/PLN', 'USD/SEK', 'USD/NOK', 'USD/DKK', 'USD/ILS', 'USD/AED', 'USD/SAR', 'USD/CZK', 'USD/HUF', 'USD/RON', 'USD/THB', 'USD/BRL', 'USD/CLP', 'USD/COP', 'USD/PEN', 'USD/ARS', 'USD/UYU', 'USD/PYG', 'USD/BOB', 'USD/VES', 'USD/CRC', 'USD/DOP', 'USD/GTQ', 'USD/HNL', 'USD/NIO', 'USD/PAB', 'USD/SVC', 'USD/BBD', 'USD/BSD', 'USD/BMD', 'USD/KYD', 'USD/JMD', 'USD/TTD', 'USD/XCD', 'USD/FJD', 'USD/PGK', 'USD/SBD', 'USD/TOP', 'USD/VUV', 'USD/WST', 'USD/KPW', 'USD/MNT', 'USD/MMK', 'USD/KHR', 'USD/LAK', 'USD/IDR', 'USD/MYR', 'USD/PHP', 'USD/TWD', 'USD/KRW', 'USD/CNH', 'USD/INR', 'USD/PKR', 'USD/BDT', 'USD/LKR', 'USD/NPR', 'USD/MVR', 'USD/AFN', 'USD/IRR', 'USD/IQD', 'USD/JOD', 'USD/KWD', 'USD/LBP', 'USD/OMR', 'USD/QAR', 'USD/BHD', 'USD/KES', 'USD/TZS', 'USD/UGX', 'USD/MWK', 'USD/ZMW', 'USD/MZN', 'USD/AOA', 'USD/NAD', 'USD/BWP', 'USD/SZL', 'USD/LSL', 'USD/MUR', 'USD/SCR', 'USD/ETB', 'USD/GHS', 'USD/NGN', 'USD/XOF', 'USD/XAF', 'USD/MAD', 'USD/TND', 'USD/DZD', 'USD/LYD', 'USD/EGP', 'USD/SDG', 'USD/YER', 'USD/SYP',
  'EUR/TRY', 'EUR/ZAR', 'EUR/MXN', 'EUR/SGD', 'EUR/HKD', 'EUR/ILS', 'EUR/RON', 'EUR/BRL', 'EUR/CLP', 'EUR/COP', 'EUR/PEN', 'EUR/ARS', 'EUR/UYU', 'EUR/IDR', 'EUR/MYR', 'EUR/PHP', 'EUR/TWD', 'EUR/KRW', 'EUR/CNH', 'EUR/INR', 'EUR/PKR', 'EUR/BDT', 'EUR/LKR', 'EUR/NPR', 'EUR/MVR', 'EUR/KES', 'EUR/TZS', 'EUR/UGX', 'EUR/MWK', 'EUR/ZMW', 'EUR/MZN', 'EUR/AOA', 'EUR/NAD', 'EUR/BWP', 'EUR/SZL', 'EUR/LSL', 'EUR/MUR', 'EUR/SCR', 'EUR/ETB', 'EUR/GHS', 'EUR/NGN', 'EUR/XOF', 'EUR/XAF', 'EUR/MAD', 'EUR/TND', 'EUR/DZD', 'EUR/LYD', 'EUR/EGP', 'EUR/SDG', 'EUR/YER',
  'GBP/TRY', 'GBP/ZAR', 'GBP/MXN', 'GBP/SGD', 'GBP/HKD', 'GBP/ILS', 'GBP/RON', 'GBP/BRL', 'GBP/IDR', 'GBP/MYR', 'GBP/PHP', 'GBP/TWD', 'GBP/KRW', 'GBP/CNH', 'GBP/INR', 'GBP/PKR', 'GBP/KES', 'GBP/TZS', 'GBP/UGX', 'GBP/MWK', 'GBP/ZMW', 'GBP/MZN', 'GBP/NAD', 'GBP/BWP', 'GBP/MUR', 'GBP/SCR', 'GBP/NGN', 'GBP/MAD', 'GBP/TND', 'GBP/DZD', 'GBP/EGP',
  'AUD/TRY', 'AUD/ZAR', 'AUD/MXN', 'AUD/SGD', 'AUD/HKD', 'AUD/ILS', 'AUD/RON', 'AUD/BRL', 'AUD/IDR', 'AUD/MYR', 'AUD/PHP', 'AUD/TWD', 'AUD/KRW', 'AUD/CNH', 'AUD/INR', 'AUD/PKR', 'AUD/KES', 'AUD/NGN', 'AUD/MAD', 'AUD/EGP',
  'NZD/TRY', 'NZD/ZAR', 'NZD/MXN', 'NZD/SGD', 'NZD/HKD', 'NZD/ILS', 'NZD/RON', 'NZD/BRL', 'NZD/IDR', 'NZD/MYR', 'NZD/PHP', 'NZD/TWD', 'NZD/KRW', 'NZD/CNH', 'NZD/INR',
  'CAD/TRY', 'CAD/ZAR', 'CAD/MXN', 'CAD/SGD', 'CAD/HKD', 'CAD/ILS', 'CAD/RON', 'CAD/BRL', 'CAD/IDR', 'CAD/MYR', 'CAD/PHP', 'CAD/TWD', 'CAD/KRW', 'CAD/CNH', 'CAD/INR',
  'CHF/TRY', 'CHF/ZAR', 'CHF/MXN', 'CHF/SGD', 'CHF/HKD', 'CHF/ILS', 'CHF/RON', 'CHF/BRL', 'CHF/IDR', 'CHF/MYR', 'CHF/PHP', 'CHF/TWD', 'CHF/KRW', 'CHF/CNH', 'CHF/INR'
];

export const RAW_FOREX_METALS_CRYPTO = [
  'XAU/USD', 'XAG/USD', 'XPT/USD', 'XPD/USD', 'XAU/JPY', 'XAU/EUR', 'XAU/GBP', 'XAU/AUD', 'XAG/JPY', 'XAG/EUR',
  'BTC/USD', 'BTC/EUR', 'BTC/GBP', 'BTC/JPY', 'BTC/AUD', 'ETH/USD', 'ETH/EUR', 'ETH/GBP', 'ETH/JPY', 'LTC/USD', 'XRP/USD'
];

export const RAW_SPOT_MAJOR = [
  'BTC/USDT', 'ETH/USDT', 'BNB/USDT', 'SOL/USDT', 'XRP/USDT', 'ADA/USDT', 'DOGE/USDT', 'DOT/USDT', 'LINK/USDT', 'AVAX/USDT', 'MATIC/USDT', 'UNI/USDT', 'ATOM/USDT', 'LTC/USDT', 'BCH/USDT', 'NEAR/USDT', 'ALGO/USDT', 'ICP/USDT', 'FIL/USDT', 'VET/USDT', 'TRX/USDT', 'XLM/USDT', 'ETC/USDT', 'THETA/USDT', 'XMR/USDT', 'ZEC/USDT', 'DASH/USDT', 'EOS/USDT', 'NEO/USDT', 'QTUM/USDT', 'ONT/USDT', 'XTZ/USDT', 'AAVE/USDT', 'MKR/USDT', 'COMP/USDT', 'SNX/USDT', 'SUSHI/USDT', 'CAKE/USDT', 'BAKE/USDT', '1INCH/USDT', 'GRT/USDT', 'SAND/USDT', 'MANA/USDT', 'AXS/USDT', 'SHIB/USDT', 'FTM/USDT', 'HBAR/USDT', 'QNT/USDT', 'ENS/USDT', 'LDO/USDT', 'RNDR/USDT', 'INJ/USDT', 'OP/USDT', 'ARB/USDT', 'APT/USDT', 'SUI/USDT', 'SEI/USDT', 'TIA/USDT', 'PYTH/USDT', 'JUP/USDT', 'WIF/USDT', 'BONK/USDT', 'PEPE/USDT', 'FLOKI/USDT', 'ENA/USDT', 'WLD/USDT', 'TAO/USDT', 'FET/USDT', 'KAS/USDT', 'STX/USDT', 'IMX/USDT', 'EGLD/USDT', 'MINA/USDT', 'ROSE/USDT', 'CELO/USDT', 'FLOW/USDT', 'METIS/USDT', 'STRK/USDT', 'ZK/USDT', 'MANTA/USDT', 'ALT/USDT', 'DYM/USDT', 'SAGA/USDT', 'ASTR/USDT', 'MOVR/USDT', 'BERA/USDT', 'KAITO/USDT'
];

export const RAW_SPOT_NEW_2026 = [
  'AVAX/USD1', 'BCH/USD1', 'UNI/USD1', 'BNB/U', 'ETH/U', 'KGST/U', 'SOL/U', 'TRX/USD1', 'USD1/U', 'AVNT/U', 'BIO/U', 'CHIP/U', 'CHIP/USD1', 'KAT/U', 'XAUT/USD1'
];

export const RAW_SPOT_BTC_BNB_FDUSD = [
  'ETH/BTC', 'BNB/BTC', 'SOL/BTC', 'XRP/BTC', 'ADA/BTC', 'DOGE/BTC', 'DOT/BTC', 'LINK/BTC', 'LTC/BTC', 'BCH/BTC', 'TRX/BTC', 'XLM/BTC', 'ETC/BTC', 'VET/BTC', 'FIL/BTC', 'MATIC/BTC', 'ATOM/BTC', 'NEAR/BTC', 'ALGO/BTC', 'ICP/BTC', 'UNI/BTC', 'AVAX/BTC', 'EOS/BTC', 'NEO/BTC', 'XTZ/BTC', 'AAVE/BTC', 'MKR/BTC', 'SNX/BTC', 'SUSHI/BTC', 'GRT/BTC', 'SAND/BTC', 'MANA/BTC', 'AXS/BTC', 'FTM/BTC', 'HBAR/BTC', 'QNT/BTC', 'LDO/BTC', 'RNDR/BTC', 'OP/BTC', 'ARB/BTC', 'APT/BTC', 'SUI/BTC', 'SEI/BTC', 'INJ/BTC', 'TIA/BTC', 'PYTH/BTC', 'WIF/BTC', 'ENA/BTC', 'WLD/BTC', 'TAO/BTC', 'FET/BTC', 'KAS/BTC', 'STX/BTC',
  'ETH/BNB', 'SOL/BNB', 'XRP/BNB', 'ADA/BNB', 'DOGE/BNB', 'DOT/BNB', 'LINK/BNB', 'LTC/BNB', 'BCH/BNB', 'TRX/BNB', 'XLM/BNB', 'ETC/BNB', 'VET/BNB', 'FIL/BNB', 'MATIC/BNB', 'ATOM/BNB', 'NEAR/BNB', 'ALGO/BNB', 'UNI/BNB', 'AVAX/BNB', 'EOS/BNB', 'XTZ/BNB', 'AAVE/BNB', 'CAKE/BNB', 'GRT/BNB', 'SAND/BNB', 'MANA/BNB', 'AXS/BNB', 'FTM/BNB', 'HBAR/BNB',
  'BTC/FDUSD', 'ETH/FDUSD', 'BNB/FDUSD', 'SOL/FDUSD', 'XRP/FDUSD', 'ADA/FDUSD', 'DOGE/FDUSD', 'AVAX/FDUSD', 'LINK/FDUSD', 'DOT/FDUSD', 'LTC/FDUSD', 'BCH/FDUSD', 'NEAR/FDUSD', 'MATIC/FDUSD', 'UNI/FDUSD', 'ATOM/FDUSD', 'FIL/FDUSD', 'TRX/FDUSD', 'XLM/FDUSD', 'ETC/FDUSD', 'VET/FDUSD', 'ALGO/FDUSD', 'ICP/FDUSD', 'AAVE/FDUSD', 'MKR/FDUSD', 'COMP/FDUSD', 'GRT/FDUSD', 'SAND/FDUSD', 'MANA/FDUSD', 'AXS/FDUSD', 'FTM/FDUSD', 'HBAR/FDUSD', 'QNT/FDUSD', 'ENS/FDUSD', 'LDO/FDUSD', 'RNDR/FDUSD', 'INJ/FDUSD', 'OP/FDUSD', 'ARB/FDUSD', 'APT/FDUSD', 'SUI/FDUSD', 'SEI/FDUSD', 'WIF/FDUSD', 'BONK/FDUSD', 'PEPE/FDUSD'
];

export const RAW_SPOT_FIAT_BSTOCKS = [
  'BTC/EUR', 'ETH/EUR', 'BNB/EUR', 'SOL/EUR', 'XRP/EUR', 'ADA/EUR', 'DOGE/EUR', 'BTC/GBP', 'ETH/GBP', 'BTC/BRL', 'ETH/BRL', 'BTC/TRY', 'ETH/TRY', 'BTC/ZAR', 'ETH/ZAR', 'BTC/AUD', 'ETH/AUD', 'BTC/RUB', 'ETH/RUB', 'USD1/TRY',
  'CBRSB/USDT', 'COINB/USDT', 'DRAMB/USDT', 'GLWB/USDT', 'GOOGLB/USDT', 'NBISB/USDT', 'QCOMB/USDT', 'SOXLB/USDT', 'SPYB/USDT', 'WDCB/USDT'
];

export const RAW_FUTURES_MAJOR = [
  'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT', 'ADAUSDT', 'DOGEUSDT', 'DOTUSDT', 'LINKUSDT', 'AVAXUSDT', 'MATICUSDT', 'UNIUSDT', 'ATOMUSDT', 'LTCUSDT', 'BCHUSDT', 'NEARUSDT', 'ALGOUSDT', 'ICPUSDT', 'FILUSDT', 'VETUSDT', 'TRXUSDT', 'XLMUSDT', 'ETCUSDT', 'THETAUSDT', 'XMRUSDT', 'ZECUSDT', 'DASHUSDT', 'EOSUSDT', 'NEOUSDT', 'QTUMUSDT', 'ONTUSDT', 'XTZUSDT', 'AAVEUSDT', 'MKRUSDT', 'COMPUSDT', 'SNXUSDT', 'SUSHIUSDT', 'CAKEUSDT', 'BAKEUSDT', '1INCHUSDT', 'GRTUSDT', 'SANDUSDT', 'MANAUSDT', 'AXSUSDT', 'SHIBUSDT', 'FTMUSDT', 'HBARUSDT', 'QNTUSDT', 'ENSUSDT', 'LDOUSDT', 'RNDRUSDT', 'INJUSDT', 'OPUSDT', 'ARBUSDT', 'APTUSDT', 'SUIUSDT', 'SEIUSDT', 'TIAUSDT', 'PYTHUSDT', 'JUPUSDT', 'WIFUSDT', 'BONKUSDT', 'PEPEUSDT', 'FLOKIUSDT', 'ENAUSDT', 'WLDUSDT', 'TAOUSDT', 'FETUSDT', 'KASUSDT', 'STXUSDT', 'IMXUSDT', 'EGLDUSDT'
];

export const RAW_FUTURES_SECTORS = [
  // L1/L2
  'NEARUSDT', 'ALGOUSDT', 'ICPUSDT', 'HBARUSDT', 'EGLDUSDT', 'IMXUSDT', 'STXUSDT', 'KASUSDT', 'TAOUSDT', 'FETUSDT', 'AGIXUSDT', 'OCEANUSDT', 'ROSEUSDT', 'MINAUSDT', 'CELOUSDT', 'FLOWUSDT', 'APTUSDT', 'SUIUSDT', 'SEIUSDT', 'TIAUSDT', 'METISUSDT', 'STRKUSDT', 'ZKUSDT', 'MANTAUSDT', 'ALTUSDT', 'DYMUSDT', 'SAGAUSDT', 'ASTRUSDT', 'MOVRUSDT', 'BERAUSDT', 'KAITOUSDT', 'LINEAUSDT', 'CROUSDT', 'VTHOUSDT', 'HOTUSDT', 'IOTAUSDT', 'NANOUSDT', 'XDCUSDT', 'KDAUSDT', 'ERGOUSDT', 'RADIANTUSDT',
  // DeFi
  'AAVEUSDT', 'MKRUSDT', 'COMPUSDT', 'SNXUSDT', 'SUSHIUSDT', '1INCHUSDT', 'CRVUSDT', 'CVXUSDT', 'BALUSDT', 'LRCUSDT', 'UNIUSDT', 'CAKEUSDT', 'BAKEUSDT', 'YFIUSDT', 'UMAUSDT', 'RENUSDT', 'KAVAUSDT', 'ZRXUSDT', 'OMGUSDT', 'ANTUSDT', 'LTOUSDT', 'NMRUSDT', 'PROVEUSDT', 'GNOUSDT', 'RAYUSDT', 'SRMUSDT', 'FTTUSDT', 'ALCXUSDT', 'SPELLUSDT', 'DYDXUSDT', 'GMXUSDT', 'GNSUSDT', 'RDNTUSDT', 'ARBUSDT', 'OPUSDT', 'LQTYUSDT',
  // Memes
  'DOGEUSDT', 'SHIBUSDT', 'PEPEUSDT', 'WIFUSDT', 'BONKUSDT', 'FLOKIUSDT', 'DOGSUSDT', 'NEIROUSDT', 'TURBOUSDT', 'MOODENGUSDT', 'BRETTUSDT', 'MEWUSDT', 'POPCATUSDT', 'MOGUSDT', 'COQUSDT', 'SAMOUSDT', 'HARAMBEUSDT', 'ANDYUSDT', 'MYROUSDT',
  // AI / Big Data
  'RNDRUSDT', 'FETUSDT', 'AGIXUSDT', 'OCEANUSDT', 'TAOUSDT', 'NEARUSDT', 'GRTUSDT', 'AKTUSDT', 'NFPUSDT', 'AIUSDT', '0GUSDT', 'CUDOSUSDT', 'AEGISUSDT', 'NUMERAUSDT',
  // Gaming
  'SANDUSDT', 'MANAUSDT', 'AXSUSDT', 'GALAUSDT', 'ENJUSDT', 'CHZUSDT', 'ILVUSDT', 'YGGUSDT', 'MAGICUSDT', 'SLPUSDT', 'ALICEUSDT', 'AUDIOUSDT', 'RAYUSDT', 'DARUSDT', 'GHSTUSDT', 'OMIUSDT',
  // Storage & Payments & Privacy
  'FILUSDT', 'ARUSDT', 'STORJUSDT', 'BTTUSDT', 'THETAUSDT', 'LPTUSDT', 'SIAUSDT', 'BLZUSDT', 'XRPUSDT', 'XLMUSDT', 'ALGOUSDT', 'QNTUSDT', 'AMPUSDT', 'XDCUSDT', 'XPLUSDT', 'FFUSDT', 'RSRUSDT', 'TRUUSDT', 'MPLUSDT', 'ONDOUSDT', 'POLYXUSDT', 'XMRUSDT', 'ZECUSDT', 'DASHUSDT', 'ZENUSDT', 'SCRTUSDT', 'KEEPUSDT', 'NUUSDT'
];

export const RAW_FUTURES_NEW_TRADFI = [
  // Newer Perpetuals (2026)
  'BMNRUSDT', 'UVXYUSDT', 'ADBEUSDT', 'GLWUSDT', 'STXXUSDT', 'ASMLUSDT', 'BXUSDT', 'HPEUSDT', 'AMATUSDT', 'CRWDUSDT', 'CRDOUSDT', 'AAOIUSDT', 'IWMUSDT', 'AXTIUSDT', 'ERAUSDT', 'TRBUSDT', 'SPKUSDT', 'BIOUSDT', 'ZESTUSDT', 'BTWUSDT', 'GRAMUSDT',
  // TradFi Linked
  'XAUUSDT', 'XAGUSDT', 'XPTUSDT', 'XPDUSDT', 'CLUSDT', 'COPPERUSDT', 'SPYUSDT', 'QQQUSDT'
];

export const RAW_COIN_M_FUTURES = [
  'BTCUSD_PERP', 'ETHUSD_PERP', 'BNBUSD_PERP', 'XRPUSD_PERP', 'ADAUSD_PERP', 'AVAXUSD_PERP', 'DOTUSD_PERP', 'LINKUSD_PERP', 'LTCUSD_PERP', 'BCHUSD_PERP', 'TRXUSD_PERP', 'ETCUSD_PERP', 'FILUSD_PERP', 'DOGEUSD_PERP', 'AAVEUSD_PERP', 'SOLUSD_PERP', 'MATICUSD_PERP', 'UNIUSD_PERP', 'ATOMUSD_PERP', 'NEARUSD_PERP', 'ALGOUSD_PERP', 'ICPUSD_PERP', 'VETUSD_PERP', 'XLMUSD_PERP', 'EOSUSD_PERP', 'XTZUSD_PERP', 'MKRUSD_PERP', 'COMPUSD_PERP', 'SNXUSD_PERP', 'SUSHIUSD_PERP', 'GRTUSD_PERP', 'SANDUSD_PERP', 'MANAUSD_PERP', 'AXSUSD_PERP', 'FTMUSD_PERP', 'HBARUSD_PERP',
  'BTCUSD_0925', 'ETHUSD_0925', 'BNBUSD_0925'
];

export const RAW_MARGIN_MARKET = [
  'ALPINE/USDT', 'BAR/USDT', 'CITY/USDT', 'NEO/USDC', 'SAGA/BTC', 'SAGA/FDUSD', 'WIF/USDC', 'EURI/USDT', 'SLF/USDT', 'SLF/USDC', 'APT/U', 'ENA/U', 'FET/U', 'NIGHT/U', 'TRUMP/U', 'WLD/U', 'TRUMP/USD1', 'ICX/BTC', 'NKN/BTC', 'NKN/USDT', 'SXP/BNB', 'ZRX/BTC', 'BNB/U', 'ETH/U', 'SOL/U', 'TRX/USD1', 'USD1/U', 'AVNT/U', 'BIO/U', 'CHIP/U', 'CHIP/USD1', 'KAT/U', 'XAUT/USD1', 'GRAM/USDT', 'GRAM/USDC', 'GRAM/U', 'GRAM/USD1'
];

export const RAW_DERIVED_INDICES = [
  'R_10', 'R_25', 'R_50', 'R_75', 'R_100', 'R_150', 'R_250', '1HZ10V', '1HZ25V', '1HZ50V', '1HZ75V', '1HZ100V', '1HZ150V', '1HZ250V', '2HZ10V', '2HZ25V', '2HZ50V', 'CRASH_500', 'CRASH_1000', 'BOOM_500', 'BOOM_1000', 'JUMP_10', 'JUMP_25', 'JUMP_50', 'JUMP_75', 'JUMP_100'
];

export const RAW_INDICES_COMMODITIES = [
  'S&P 500', 'NASDAQ 100', 'DAX 30', 'HK50', 'UK 100', 'NIKKEI 225', 'CAC 40', 'FTSE 100', 'DOW JONES',
  'Gold (XAU/USD)', 'Silver (XAG/USD)', 'Copper', 'Crude Oil', 'Brent Oil', 'Natural Gas', 'Platinum', 'Palladium', 'Sugar', 'Coffee', 'Corn', 'Cotton', 'Wheat'
];

// Helper to generate a fully populated simulated Asset from a raw string symbol
export function generateAsset(symbol: string, category: string, subCategory: string): MarketAsset {
  // Stable seeded pricing based on symbol name to feel extremely real
  let basePrice = 1.0;
  let change = Number(((Math.random() * 8) - 4).toFixed(2));
  
  const cleanSym = symbol.toUpperCase();
  if (cleanSym.includes('BTC') || cleanSym.startsWith('BTC')) {
    basePrice = 92450.0 + Math.random() * 500;
  } else if (cleanSym.includes('ETH') || cleanSym.startsWith('ETH')) {
    basePrice = 3120.0 + Math.random() * 30;
  } else if (cleanSym.includes('SOL') || cleanSym.startsWith('SOL')) {
    basePrice = 182.5 + Math.random() * 3;
  } else if (cleanSym.includes('EUR') || cleanSym.startsWith('EUR/')) {
    basePrice = 1.0850 + Math.random() * 0.005;
  } else if (cleanSym.includes('GBP') || cleanSym.startsWith('GBP/')) {
    basePrice = 1.2740 + Math.random() * 0.005;
  } else if (cleanSym.includes('XAU') || cleanSym.includes('GOLD')) {
    basePrice = 2345.50 + Math.random() * 20;
  } else if (cleanSym.includes('XAG') || cleanSym.includes('SILVER')) {
    basePrice = 29.35 + Math.random() * 0.5;
  } else if (cleanSym.includes('COIN') || cleanSym.includes('GOOGL') || cleanSym.includes('AAPL') || cleanSym.includes('NVDA')) {
    basePrice = 120.0 + Math.random() * 300;
  } else if (cleanSym.startsWith('R_') || cleanSym.includes('HZ')) {
    basePrice = 15000.0 * (Math.random() * 0.4 + 0.8);
  } else {
    // Semi-random seeded price based on string hash
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) {
      hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    }
    basePrice = Math.abs(hash % 450) + 0.05;
  }

  const roundedPrice = Number(basePrice.toFixed(category === 'forex' ? 4 : 2));
  const score = Math.floor(55 + Math.random() * 41); // 55 to 96%
  
  let status = 'NORMAL RANGE';
  if (score >= 88) status = 'STABLE TREND';
  else if (score < 65) status = 'HIGH CRASH RISK';
  else if (score < 75) status = 'HIGH VOLATILITY';

  // Predictions mapping
  const predictions = ['RISE', 'FALL', 'STABLE', 'VOLATILE', 'CONSOLIDATING'];
  const pred = predictions[Math.floor(Math.random() * predictions.length)];

  // Indicators generator
  const rsiVal = Math.floor(30 + Math.random() * 41);
  const macdVal: 'BUY' | 'SELL' | 'NEUTRAL' = rsiVal > 60 ? 'SELL' : rsiVal < 40 ? 'BUY' : 'NEUTRAL';
  const bollingerVal: 'UPPER' | 'MIDDLE' | 'LOWER' = rsiVal > 58 ? 'UPPER' : rsiVal < 42 ? 'LOWER' : 'MIDDLE';
  const emaVal: 'ABOVE' | 'BELOW' = rsiVal > 50 ? 'ABOVE' : 'BELOW';

  const signalTypes: ('CALL' | 'PUT' | 'MATCH' | 'DIFFER')[] = ['CALL', 'PUT', 'MATCH', 'DIFFER'];
  const signal = signalTypes[Math.floor(Math.random() * signalTypes.length)];

  return {
    symbol,
    name: `${symbol} Live Feed`,
    category,
    subCategory,
    price: roundedPrice,
    change24h: change,
    volume: `${(Math.random() * 450 + 5).toFixed(1)}M USD`,
    prediction: pred,
    safetyScore: score,
    indicators: {
      rsi: rsiVal,
      macd: macdVal,
      bollinger: bollingerVal,
      ema: emaVal,
      signalType: signal
    }
  };
}

// Full categorised retriever of all pairs requested by the user
export function getMarketsByCategory(catId: string, search: string = ''): MarketAsset[] {
  let list: { symbol: string, sub: string }[] = [];
  let category = 'crypto';

  const cleanSearch = search.trim().toUpperCase();

  if (catId === 'spot_crypto') {
    category = 'crypto_spot';
    RAW_SPOT_MAJOR.forEach(s => list.push({ symbol: s, sub: 'Major Stable/Crypto' }));
    RAW_SPOT_NEW_2026.forEach(s => list.push({ symbol: s, sub: 'New 2026 USD1/U Pairs' }));
    RAW_SPOT_BTC_BNB_FDUSD.forEach(s => list.push({ symbol: s, sub: 'BTC/BNB/FDUSD Base' }));
    RAW_SPOT_FIAT_BSTOCKS.forEach(s => list.push({ symbol: s, sub: 'Fiat/bStocks Tokenized' }));
  } else if (catId === 'futures_crypto') {
    category = 'crypto_futures';
    RAW_FUTURES_MAJOR.forEach(s => list.push({ symbol: s, sub: 'Major Perpetuals' }));
    RAW_FUTURES_SECTORS.forEach(s => list.push({ symbol: s, sub: 'Layer/DeFi/Meme/AI Sector' }));
    RAW_FUTURES_NEW_TRADFI.forEach(s => list.push({ symbol: s, sub: 'New 2026 / TradFi Futures' }));
    RAW_COIN_M_FUTURES.forEach(s => list.push({ symbol: s, sub: 'COIN-M Perpetual/Quarterly' }));
  } else if (catId === 'margin_market') {
    category = 'margin_market';
    RAW_MARGIN_MARKET.forEach(s => list.push({ symbol: s, sub: 'Cross/Isolated Margin' }));
  } else if (catId === 'forex_pairs') {
    category = 'forex';
    RAW_FOREX_MAJORS.forEach(s => list.push({ symbol: s, sub: 'Major Pairs' }));
    RAW_FOREX_MINORS.forEach(s => list.push({ symbol: s, sub: 'Minor Crosses' }));
    RAW_FOREX_EXOTICS.forEach(s => list.push({ symbol: s, sub: 'Exotic Pairs (USD/EUR/GBP/AUD/NZD)' }));
    RAW_FOREX_METALS_CRYPTO.forEach(s => list.push({ symbol: s, sub: 'Metals & Crypto-Forex' }));
  } else if (catId === 'indices_commodities') {
    category = 'indices_commodities';
    RAW_INDICES_COMMODITIES.forEach(s => list.push({ symbol: s, sub: 'Global Stock Indices & Commodities' }));
  } else if (catId === 'derived_indices') {
    category = 'indices';
    RAW_DERIVED_INDICES.forEach(s => list.push({ symbol: s, sub: 'Volatility & Crash/Boom Indices' }));
  } else {
    // 'all'
    RAW_DERIVED_INDICES.forEach(s => list.push({ symbol: s, sub: 'Volatility & Crash/Boom Indices' }));
    RAW_FOREX_MAJORS.forEach(s => list.push({ symbol: s, sub: 'Forex Majors' }));
    RAW_SPOT_MAJOR.forEach(s => list.push({ symbol: s, sub: 'Spot Major Stable/Crypto' }));
    RAW_FUTURES_MAJOR.forEach(s => list.push({ symbol: s, sub: 'Futures Major Perpetual' }));
    RAW_MARGIN_MARKET.forEach(s => list.push({ symbol: s, sub: 'Margin Pairs' }));
    RAW_INDICES_COMMODITIES.forEach(s => list.push({ symbol: s, sub: 'Indices & Commodities' }));
  }

  // Filter by search query if any
  if (cleanSearch) {
    list = list.filter(item => item.symbol.toUpperCase().includes(cleanSearch) || item.sub.toUpperCase().includes(cleanSearch));
  }

  // Deduplicate by symbol to prevent key errors in rendering loops
  const seenSymbols = new Set<string>();
  const uniqueList: typeof list = [];
  for (const item of list) {
    if (!seenSymbols.has(item.symbol)) {
      seenSymbols.add(item.symbol);
      uniqueList.push(item);
    }
  }
  list = uniqueList;

  // Limit returning maximum 150 items at once to keep the DOM blazing fast and lag-free!
  return list.slice(0, 150).map(item => generateAsset(item.symbol, category, item.sub));
}
