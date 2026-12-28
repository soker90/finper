import YahooFinance from 'yahoo-finance2'
import config from '../../config'

interface PriceCache {
  price: number
  currency: string | null
  ts: number
}

export interface StockQuote {
  price: number | null
  currency: string | null
}

export interface IStockPriceProvider {
  getPrice(ticker: string): Promise<number | null>
  getQuote?(ticker: string): Promise<StockQuote>
}

export class YahooPriceProvider implements IStockPriceProvider {
  private cache = new Map<string, PriceCache>()
  private yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] })

  public async getPrice (ticker: string): Promise<number | null> {
    return (await this.getQuote(ticker)).price
  }

  public async getQuote (ticker: string): Promise<StockQuote> {
    const cached = this.cache.get(ticker)
    if (cached && Date.now() - cached.ts < config.stocks.cacheDurationMs) {
      return { price: cached.price, currency: cached.currency }
    }

    try {
      const quote = await this.yahooFinance.quote(ticker) as { regularMarketPrice?: number; currency?: string }
      const price = quote?.regularMarketPrice ?? null
      const currency = quote?.currency ?? null
      if (price !== null) {
        this.cache.set(ticker, { price, currency, ts: Date.now() })
      }
      return { price, currency }
    } catch {
      return { price: null, currency: null }
    }
  }
}
