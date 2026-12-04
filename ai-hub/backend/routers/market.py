from __future__ import annotations

import asyncio
import datetime as dt
import math
import time
from typing import Any

import httpx
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from core.config import get_env_value, settings
from services.registry import get_project_meta

router = APIRouter(prefix="/api/market", tags=["market"])

ALLOWED_PERIODS = {"1mo", "3mo", "6mo", "1y"}
_STOCK_CACHE: dict[tuple[str, str], tuple[float, dict[str, Any]]] = {}
_CACHE_TTL_SECONDS = 300.0
_HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


def _clean_float(val: Any) -> float | None:
    try:
        f = float(val)
        return None if (math.isnan(f) or math.isinf(f)) else round(f, 2)
    except Exception:
        return None


async def _fetch_stock_bundle(ticker: str, period: str) -> dict[str, Any]:
    symbol = ticker.strip().upper()
    now = time.time()
    cached = _STOCK_CACHE.get((symbol, period))
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]

    chart_url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range={period}&interval=1d"
    news_url = f"https://query1.finance.yahoo.com/v1/finance/search?q={symbol}&newsCount=8&quotesCount=1"

    async with httpx.AsyncClient(headers=_HEADERS, timeout=15.0) as client:
        chart_resp, news_resp = await asyncio.gather(
            client.get(chart_url),
            client.get(news_url),
            return_exceptions=True,
        )

    if isinstance(chart_resp, Exception) or chart_resp.status_code != 200:
        raise ValueError(f"Unable to retrieve chart data for ticker '{symbol}'.")

    chart_json = chart_resp.json()
    results = (chart_json.get("chart") or {}).get("result") or []
    if not results:
        raise ValueError(f"No market history found for ticker '{symbol}'.")

    result = results[0]
    meta = result.get("meta") or {}
    timestamps = result.get("timestamp") or []
    quote = ((result.get("indicators") or {}).get("quote") or [{}])[0]

    opens = quote.get("open") or []
    highs = quote.get("high") or []
    lows = quote.get("low") or []
    closes = quote.get("close") or []
    volumes = quote.get("volume") or []

    series: list[dict[str, Any]] = []
    for idx, ts in enumerate(timestamps):
        close_val = _clean_float(closes[idx] if idx < len(closes) else None)
        if close_val is None:
            continue
        series.append({
            "date": dt.datetime.fromtimestamp(ts, tz=dt.timezone.utc).strftime("%Y-%m-%d"),
            "open": _clean_float(opens[idx] if idx < len(opens) else None),
            "high": _clean_float(highs[idx] if idx < len(highs) else None),
            "low": _clean_float(lows[idx] if idx < len(lows) else None),
            "close": close_val,
            "volume": int(volumes[idx] or 0) if idx < len(volumes) and volumes[idx] is not None else 0,
        })

    if not series:
        raise ValueError(f"No trading price series returned for ticker '{symbol}'.")

    latest_close = series[-1]["close"]
    prev_close = series[-2]["close"] if len(series) > 1 else latest_close
    current_price = _clean_float(meta.get("regularMarketPrice")) or latest_close
    change = round((current_price - prev_close), 2) if (current_price is not None and prev_close is not None) else 0.0
    change_pct = round((change / prev_close) * 100, 2) if (prev_close and prev_close != 0) else 0.0

    news_items: list[dict[str, Any]] = []
    quote_meta: dict[str, Any] = {}
    if not isinstance(news_resp, Exception) and news_resp.status_code == 200:
        search_json = news_resp.json()
        quotes = search_json.get("quotes") or []
        if quotes:
            quote_meta = quotes[0]
        for item in (search_json.get("news") or [])[:8]:
            pub_ts = item.get("providerPublishTime")
            pub_str = (
                dt.datetime.fromtimestamp(pub_ts, tz=dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
                if isinstance(pub_ts, (int, float))
                else ""
            )
            news_items.append({
                "title": item.get("title") or "Market Update",
                "publisher": item.get("publisher") or "Yahoo Finance",
                "published_at": pub_str,
                "link": item.get("link") or "",
                "summary": "",
            })

    bundle = {
        "ticker": symbol,
        "period": period,
        "company_name": meta.get("shortName") or meta.get("longName") or quote_meta.get("shortname") or symbol,
        "sector": quote_meta.get("sectorDisp") or quote_meta.get("sector") or meta.get("instrumentType") or "Equities",
        "industry": quote_meta.get("industryDisp") or quote_meta.get("industry") or meta.get("fullExchangeName") or "Public Market",
        "currency": meta.get("currency") or "USD",
        "current_price": current_price,
        "change": change,
        "change_percent": change_pct,
        "market_cap": None,
        "pe_ratio": None,
        "fifty_two_week_high": _clean_float(meta.get("fiftyTwoWeekHigh")),
        "fifty_two_week_low": _clean_float(meta.get("fiftyTwoWeekLow")),
        "summary": "",
        "history": series,
        "news": news_items,
        "recommendations": {},
    }
    _STOCK_CACHE[(symbol, period)] = (now, bundle)
    return bundle


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("market-insight").model_dump()


@router.get("/stock/{ticker}")
async def get_stock(ticker: str, period: str = "3mo") -> Any:
    clean_ticker = ticker.strip().upper()
    if not clean_ticker or len(clean_ticker) > 12:
        return JSONResponse(
            status_code=400,
            content={"error": "INVALID_TICKER", "message": "Provide a valid stock ticker symbol such as AAPL or NVDA.", "details": {}},
        )
    if period not in ALLOWED_PERIODS:
        period = "3mo"
    try:
        return await asyncio.wait_for(_fetch_stock_bundle(clean_ticker, period), timeout=20.0)
    except ValueError as exc:
        return JSONResponse(status_code=404, content={"error": "TICKER_NOT_FOUND", "message": str(exc), "details": {"ticker": clean_ticker}})
    except asyncio.TimeoutError:
        return JSONResponse(status_code=504, content={"error": "MARKET_TIMEOUT", "message": "Yahoo Finance request timed out.", "details": {}})
    except Exception as exc:
        return JSONResponse(
            status_code=500,
            content={"error": "MARKET_FETCH_FAILED", "message": "Unable to retrieve stock data.", "details": {"reason": str(exc)}},
        )


class MarketAnalyzeRequest(BaseModel):
    ticker: str = Field(..., min_length=1, max_length=12)
    question: str = Field(default="Summarize recent performance, valuation metrics, and key news drivers.", max_length=500)


@router.post("/analyze")
async def analyze_stock(payload: MarketAnalyzeRequest) -> Any:
    thesys_key = get_env_value("THESYS_API_KEY")
    groq_key = get_env_value("GROQ_API_KEY")
    if not thesys_key and not groq_key:
        return JSONResponse(
            status_code=428,
            content={
                "error": "API_KEY_REQUIRED",
                "message": "GROQ_API_KEY or THESYS_API_KEY is required for AI analyst commentary. Live charts and news remain available.",
                "details": {
                    "missing_keys": ["GROQ_API_KEY"],
                    "instructions": "Add GROQ_API_KEY or THESYS_API_KEY in ai-hub/.env to enable AI generated financial commentary.",
                },
            },
        )
    try:
        bundle = await asyncio.wait_for(_fetch_stock_bundle(payload.ticker, "3mo"), timeout=20.0)
        prompt = (
            f"You are MarketInsight, an equity research assistant. Analyze {bundle['company_name']} ({bundle['ticker']}). "
            f"Current price: {bundle['current_price']} {bundle['currency']}, 1-day change: {bundle['change_percent']}%, "
            f"52-week range: {bundle['fifty_two_week_low']} to {bundle['fifty_two_week_high']}, sector: {bundle['sector']}. "
            f"Recent headlines: {[n['title'] for n in bundle['news'][:5]]}. "
            f"User Question: {payload.question}\n"
            f"Provide a structured, concise Markdown analysis with Price Momentum, Key Drivers & News, and Risk Factors."
        )
        if thesys_key:
            from langchain_openai import ChatOpenAI

            llm = ChatOpenAI(
                api_key=thesys_key,
                model="c1/openai/gpt-5/v-20250930",
                base_url="https://api.thesys.dev/v1/embed/",
            )
        else:
            from langchain_groq import ChatGroq

            llm = ChatGroq(api_key=groq_key, model=settings.GROQ_MODEL, temperature=0.3)

        res = await asyncio.wait_for(asyncio.to_thread(llm.invoke, prompt), timeout=60.0)
        return {"ticker": bundle["ticker"], "analysis": str(res.content)}
    except Exception as exc:
        return JSONResponse(
            status_code=500,
            content={"error": "ANALYSIS_FAILED", "message": "MarketInsight AI analysis failed.", "details": {"reason": str(exc)}},
        )
