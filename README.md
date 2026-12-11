# Chain Almanac data

Hourly readings behind [chainalmanac.com](https://chainalmanac.com): perpetual funding on Hyperliquid, Binance and Bybit, and the cheapest way to move 1,000 USDC between ten chains. Files are plain CSV, one per month, and new readings are added several times a day.

The series start on 25 November 2026.

## Files

| Folder | One row is | Rows per day |
| --- | --- | --- |
| [`data/funding`](data/funding) | the funding rate of one asset on one venue at one hourly reading | about 720 |
| [`data/bridge-costs`](data/bridge-costs) | the cheapest route for one direction at one hourly reading | about 2,160 |

### Funding

Ten assets: BTC, ETH, SOL, HYPE, XRP, ZEC, NEAR, LINK, AAVE, XMR.

| Column | Meaning |
| --- | --- |
| `measured_utc` | time of the reading, ISO 8601, UTC |
| `asset` | ticker |
| `venue` | `hyperliquid`, `binance` or `bybit` |
| `rate` | predicted funding for the next payment, as a fraction: 0.0001 is 0.01% |
| `interval_hours` | hours between payments on that venue: 1 on Hyperliquid, usually 8 or 4 on the others |
| `annualised_pct` | `rate / interval_hours * 8760 * 100` |

All three venues are read from Hyperliquid's public `predictedFundings` endpoint, so the Binance and Bybit figures are the ones Hyperliquid reports for them. A venue is missing from a reading when the endpoint returned nothing for it.

### Bridge costs

Ninety directions between Ethereum, Arbitrum, Base, Optimism, Polygon, BNB Chain, Avalanche, Linea, HyperEVM and Solana.

| Column | Meaning |
| --- | --- |
| `measured_utc` | time of the reading, ISO 8601, UTC |
| `from_chain`, `to_chain` | the direction |
| `amount_usdc` | amount quoted, always 1000 |
| `cheapest_bridge` | bridge or route with the lowest cost in that reading |
| `cost_usd` | 1,000 minus the USDC received, plus gas on the source chain |
| `gas_usd` | the gas part of the cost |
| `duration_s` | the bridge's own estimate of transfer time, in seconds |
| `bridges_quoted` | how many routes returned a quote in that reading |

Quotes come from the LI.FI API, asked for USDC to USDC with no integrator fee. The cost includes whatever LI.FI itself charges inside the quote, so sending through a bridge directly can cost less. These are quotes, not executed transfers, and the durations are estimates we did not time.

## Gaps

Readings are taken at five minutes past the hour. Some hours are missing:

- 4 to 8 December 2026, afternoon and evening UTC: the database hit a daily quota and rejected writes. On 4 December nothing after 15:05; on 5 and 6 December nothing after 16:05; on 7 December 15:05 to 18:05 and 20:05 onwards; on 8 December nothing after 13:05.
- 10 December 2026, 07:05: a database error, part of the reading was lost.

Anything that depends on the hour of day should check coverage for those dates first.

## Using it

```python
import pandas as pd

funding = pd.concat(pd.read_csv(f"https://raw.githubusercontent.com/MaxOnOffer/chainalmanac-data/main/data/funding/{m}.csv",
                                parse_dates=["measured_utc"]) for m in ["2026-11", "2026-12"])
btc = funding[funding.asset == "BTC"].pivot(index="measured_utc", columns="venue", values="annualised_pct")
print(btc.describe())
```

The same files are on Hugging Face as [MaxOnOffer/chainalmanac](https://huggingface.co/datasets/MaxOnOffer/chainalmanac), where they can be browsed in the dataset viewer.

To refresh a local copy, run `node scripts/update.mjs` (Node 20 or newer, no dependencies). It fetches the last 30 days from the site and merges them into the monthly files.

[When is it cheapest to bridge USDC](https://chainalmanac.com/research/when-is-it-cheapest-to-bridge) is built on the bridge-cost files. The method for every number on the site is at [chainalmanac.com/methodology](https://chainalmanac.com/methodology).

## Licence

[CC BY 4.0](LICENSE). Use the data for anything, including commercial work, and credit "Chain Almanac" with a link to https://chainalmanac.com.

Found a wrong number? Open an issue with the row.
