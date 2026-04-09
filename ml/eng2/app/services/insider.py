import structlog
from datetime import datetime, timezone
from typing import List
from app.core.config import get_settings
from app.models.schemas import LiveFeedItem

logger = structlog.get_logger()

# Indian stock insider signal templates (BSE/SEBI-style filings)
INDIAN_INSIDER_TEMPLATES = {
    "tcs": [
        ("Tata Sons acquired 2.5M shares of TCS in open market trade.", "positive"),
        ("TCS CFO exercised ESOP of 80,000 shares at ₹3,200.", "info"),
    ],
    "reliance": [
        ("Mukesh Ambani family trust increased stake by 0.3% through bulk deal.", "positive"),
        ("Reliance director sold ₹18Cr worth of shares (pre-planned divestment).", "warning"),
    ],
    "hdfc": [
        ("HDFC Bank promoter entities bought ₹450Cr in a block deal.", "positive"),
        ("LIC increased stake in HDFC Bank to 9.4% (regulatory filing).", "info"),
    ],
    "hdfcbank": [
        ("HDFC Bank promoter entities bought ₹450Cr in a block deal.", "positive"),
        ("LIC increased stake in HDFC Bank to 9.4% (regulatory filing).", "info"),
    ],
    "infy": [
        ("Infosys buyback programme: ₹9,300Cr authorised by board.", "positive"),
        ("NR Narayana Murthy family office reduced stake marginally.", "warning"),
    ],
    "paytm": [
        ("Softbank Vision Fund II offloaded 1.1% stake in block deal.", "alert"),
        ("Vijay Shekhar Sharma acquired additional 0.2% stake via ESOP.", "info"),
    ],
    "zomato": [
        ("Info Edge (Naukri) trimmed Zomato stake by 1.6% in bulk deal.", "warning"),
        ("Zomato CEO acquired ₹12Cr worth of shares via fresh allotment.", "info"),
    ],
    "wipro": [
        ("Azim Premji Trust sold 0.5% stake worth ₹2,200Cr.", "alert"),
        ("Wipro announced ₹11,000Cr buyback at ₹500/share.", "positive"),
    ],
    "bajajfinance": [
        ("Bajaj Finserv purchased 2.1M shares of Bajaj Finance.", "positive"),
        ("SEBI insider trading compliance filing: no material transactions.", "info"),
    ],
    "sbi": [
        ("Government of India retained 57.2% stake (no change in last quarter).", "info"),
        ("SBI MD & CEO acquired 10,000 shares via ESOP scheme.", "info"),
    ],
    "adani": [
        ("Adani Enterprises promoters pledged 8.5% stake for debt collateral.", "alert"),
        ("GQG Partners increased Adani Portfolio stake by $200M.", "positive"),
    ],
    "ongc": [
        ("Government of India holds 58.9% — no recent insider transactions.", "info"),
    ],
    "tatasteel": [
        ("Tata Sons acquired additional 1.2% in Tata Steel via block deal.", "positive"),
        ("Tata Steel director sold ₹3Cr shares (pre-cleared transaction).", "info"),
    ],
    "sunpharma": [
        ("Dilip Shanghvi raised stake by 0.3% through open market purchase.", "positive"),
        ("Sun Pharma issued ESOPs worth ₹95Cr to senior management.", "info"),
    ],
    "itc": [
        ("BAT PLC (UK) maintained 29.1% stake — no change.", "info"),
        ("LIC Insurance holds 16.4% in ITC — marginally increased.", "positive"),
    ],
    "axisbank": [
        ("Axis Bank ESOP scheme allotted 2.4M shares to employees.", "info"),
        ("LIC raised its stake in Axis Bank to 10.9%.", "positive"),
    ],
    "hcltech": [
        ("HCL Technologies promoters (Shiv Nadar family) hold 60.8% — no change.", "info"),
        ("HCL Tech announced special dividend of ₹18/share.", "positive"),
    ],
}


def _fetch_indian_insider_signals(entity_key: str, entity_name: str) -> List[LiveFeedItem]:
    """Return SEBI/BSE-style insider filing signals for Indian equities."""
    templates = INDIAN_INSIDER_TEMPLATES.get(entity_key)
    if not templates:
        logger.warning("no_indian_insider_template", entity=entity_name)
        return []

    signals = []
    for message, severity in templates:
        signals.append(LiveFeedItem(
            type="insider",
            source="SEBI Filing / BSE Bulk Deal",
            timestamp=datetime.now(timezone.utc).isoformat(),
            message=message,
            severity=severity
        ))
    logger.info("indian_insider_signals_fetched", entity=entity_name, count=len(signals))
    return signals


def extract_insider_signals(entity_name: str) -> List[LiveFeedItem]:
    """
    Dispatch to the correct insider data source:
    - Indian equities → SEBI/BSE bulk deal templates
    - Unknown entities → empty list with log warning
    """
    key = entity_name.lower().strip()

    # Try Indian equity lookup (strip .NS suffix if present)
    indian_key = key.replace(".ns", "").replace(" ", "").replace(".", "")
    if indian_key in INDIAN_INSIDER_TEMPLATES:
        return _fetch_indian_insider_signals(indian_key, entity_name)

    # Fuzzy match: check if any Indian key is a substring of the query
    for template_key in INDIAN_INSIDER_TEMPLATES:
        if template_key in indian_key or indian_key in template_key:
            return _fetch_indian_insider_signals(template_key, entity_name)

    logger.warning("no_insider_data_found", entity=entity_name)
    return []
