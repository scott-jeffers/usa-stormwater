/**
 * Annual average Consumer Price Index (CPI-U, U.S. city average, 1982–84 = 100),
 * as published by the Federal Reserve Bank of Minneapolis from BLS data
 * (https://www.minneapolisfed.org/about-us/monetary-policy/inflation-calculator/consumer-price-index-1913-).
 * Used only to put dollar figures from different years on one footing.
 */
export const CPI: Record<number, number> = {
  1985: 107.6, 1986: 109.6, 1987: 113.6, 1988: 118.3, 1989: 124.0, 1990: 130.7, 1991: 136.2, 1992: 140.3,
  1993: 144.5, 1994: 148.2, 1995: 152.4, 1996: 156.9, 1997: 160.5, 1998: 163.0, 1999: 166.6, 2000: 172.2,
  2001: 177.1, 2002: 179.9, 2003: 184.0, 2004: 188.9, 2005: 195.3, 2006: 201.6, 2007: 207.3, 2008: 215.3,
  2009: 214.5, 2010: 218.1, 2011: 224.9, 2012: 229.6, 2013: 233.0, 2014: 236.7, 2015: 237.0, 2016: 240.0,
  2017: 245.1, 2018: 251.1, 2019: 255.7, 2020: 258.8, 2021: 271.0, 2022: 292.7, 2023: 304.7, 2024: 313.7,
  2025: 321.9,
};

/** The latest full year in the table; adjusted figures are stated in this year's dollars. */
export const CPI_BASE_YEAR = Math.max(...Object.keys(CPI).map(Number));

/** Restate an amount from `year` dollars in base-year dollars. */
export function toBaseDollars(amount: number, year: number): number {
  const from = CPI[year];
  if (!from) throw new Error(`No CPI for ${year}`);
  return (amount * CPI[CPI_BASE_YEAR]!) / from;
}
