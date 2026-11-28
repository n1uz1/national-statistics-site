// Page content and static components. Interactive state lives in main.js.
const AtlasViews = (() => {
  const { countries, indicators, years, source } = AtlasData;
  const { format, latest, series } = AtlasValues;
  const firstYear = years[0];
  const finalYear = years[latest];
  const period = `${firstYear}–${finalYear}`;
  const life = indicators.find(indicator => indicator.format === "years");
  const japan = countries.find(country => country.name === "Japan");
  const wdi = "https://databank.worldbank.org/source/world-development-indicators";
  const sourceLabel = "World Bank, World Development Indicators";
  const icons = {
    people: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',
    money: '<path d="M4 20V5m0 15h16M8 15l4-4 3 2 5-6m-4 0h4v4"/>',
    years: '<path d="M20.8 5.6a4.5 4.5 0 0 0-6.4 0L12 8l-2.4-2.4a4.5 4.5 0 0 0-6.4 6.4l8.8 8.7 8.8-8.7a4.5 4.5 0 0 0 0-6.4Z"/><path d="M4 12h4l2-3 3 6 2-3h5"/>',
    percent: '<path d="M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/>',
    births: '<path d="M12 21v-9M12 16c-6 0-8-3-8-7 5 0 8 2 8 7Zm0-4c0-5 3-8 8-8 0 5-3 8-8 8Z"/>',
    deaths: '<path d="M12 22s7-3 7-10V5l-7-3-7 3v7c0 7 7 10 7 10Z"/><path d="M9 12h6m-3-3v6"/>'
  };

  function icon(name) {
    return `<span class="topic-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg></span>`;
  }

  const indicatorLink = indicator => `#/indicator/${indicator.slug}`;
  const countryLink = country => `#/country/${country.code}`;
  const citation = date => `<p class="source">Source: ${sourceLabel} (${date})</p>`;
  const external = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const shell = (content, extra = "") => `<div class="wrap page ${extra}">${content}</div>`;
  const eyebrow = text => `<p class="eyebrow"><span></span>${text}</p>`;
  const color = (country, emphasis) => country === emphasis ? AtlasCharts.accent : country.color;

  function chartMount(label) {
    return `<div class="chart-surface" tabindex="0" role="group"
      aria-label="${label}. Use the left and right arrow keys to inspect years."></div>`;
  }

  function legend(countries, emphasis) {
    return countries.map(country =>
      `<span class="legend-item"><i style="--country:${color(country, emphasis)}"></i>${country.name}</span>`).join("");
  }

  function countryCards() {
    return countries.map(country => `<a class="country-card" href="${countryLink(country)}">
      <i style="--country:${country.color}" aria-hidden="true"></i>
      <span><strong>${country.name}</strong><small>${country.region}</small></span>
      </a>`).join("");
  }

  function topicCards() {
    return indicators.map(indicator => `<a class="topic-card" href="${indicatorLink(indicator)}">
      ${icon(indicator.format)}<h3>${indicator.name}</h3><p>${indicator.description}</p>
      </a>`).join("");
  }

  function insightCards() {
    const population = indicators.find(indicator => indicator.format === "people");
    const internet = indicators.find(indicator => indicator.format === "percent");
    const mortality = indicators.find(indicator => indicator.format === "deaths");
    const china = countries.find(country => country.name === "China");
    const india = countries.find(country => country.name === "India");
    const nigeria = countries.find(country => country.name === "Nigeria");
    const chinaValues = series(population, china);
    const peak = chinaValues.indexOf(Math.max(...chinaValues));
    const stories = [
      [population, china, `China’s population fell after ${years[peak]}`,
        `It peaked at ${format(population, chinaValues[peak], true)} in ${years[peak]} and stood at ${format(population, chinaValues[latest], true)} in ${finalYear}.`],
      [internet, india, "Internet use rose rapidly in India",
        `Use climbed from ${format(internet, series(internet, india)[0])} in ${firstYear} to ${format(internet, series(internet, india)[latest])} in ${finalYear}.`],
      [mortality, nigeria, "Child mortality declined in Nigeria",
        `Under-five deaths fell from ${format(mortality, series(mortality, nigeria)[0])} to ${format(mortality, series(mortality, nigeria)[latest])} per 1,000 live births.`]
    ];
    return stories.map(([indicator, country, title, detail]) => `<article class="insight-card">
      <p class="mini-label">${indicator.name} · ${country.name}</p>
      <h3><a href="${indicatorLink(indicator)}">${title}</a></h3><p>${detail}</p>
      ${AtlasCharts.spark(indicator, country)}
      ${citation(period)}
    </article>`).join("");
  }

  function home() {
    return `
      <section class="hero">
        <div class="wrap hero-inner">
          <div class="hero-copy">
            ${eyebrow("The national statistics atlas")}
            <h1>Every country’s numbers,<br>in one place.</h1>
            <p>Explore how populations, health and living standards have changed across eight countries.</p>
            <div class="hero-links">
              <a class="button button-paper" href="#/topics">Explore indicators</a>
              <a class="button button-outline" href="#/compare">Compare countries</a>
            </div>
          </div>
          <div class="hero-data">
            <div class="atlas-grid" aria-hidden="true">
              <svg viewBox="0 0 420 260" preserveAspectRatio="xMidYMid slice" fill="none">
                <defs><pattern id="atlas-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24"/></pattern></defs>
                <path d="M0 0H420V260H0z" fill="url(#atlas-grid)" stroke="none"/>
                <circle cx="272" cy="99" r="127"/>
                <ellipse cx="272" cy="99" rx="90" ry="127"/>
                <ellipse cx="272" cy="99" rx="44" ry="127"/>
                <path d="M145 99h254M158 43c63 26 163 26 228 0M158 155c63-26 163-26 228 0M272 0v226"/>
                <path d="M365 38v24m-12-12h24M163 99v14m-7-7h14" class="atlas-cross"/>
              </svg>
            </div>
            <dl class="hero-counts">
              <div><dt>Countries</dt><dd>${countries.length}</dd></div>
              <div><dt>Indicators</dt><dd>${indicators.length}</dd></div>
              <div><dt>Annual data</dt><dd>${period}</dd></div>
            </dl>
            ${citation(period)}
          </div>
        </div>
      </section>
      <div class="wrap home-body">
        <section class="featured" aria-labelledby="featured-title">
          <div class="featured-side">
            ${eyebrow("Featured indicator")}
            <h2 id="featured-title">Life expectancy</h2>
            <p>People lived longer in every country in this atlas in ${finalYear} than in ${firstYear}.</p>
            <div class="feature-stat"><strong>${format(life, series(life, japan)[latest])}</strong> <span>years</span>
              <p>Japan · ${finalYear}</p></div>
            ${citation(finalYear)}
            <a class="text-link" href="${indicatorLink(life)}">Explore life expectancy</a>
          </div>
          <figure class="feature-figure">
            <div class="figure-top"><strong>Life expectancy at birth</strong><span>${period}</span></div>
            <div class="axis-label">Years</div>
            ${chartMount("Life expectancy at birth in eight countries")}
            <div class="legend">${legend(countries, japan)}</div>
            <figcaption>${citation(period)}</figcaption>
          </figure>
        </section>
        <section id="topics" class="home-section" aria-labelledby="topics-title">
          ${eyebrow("Explore the data")}<h2 id="topics-title">Indicators</h2>
          <div class="topic-grid">${topicCards()}</div>
        </section>
        <section id="countries" class="home-section" aria-labelledby="countries-title">
          ${eyebrow("Country profiles")}<h2 id="countries-title">Countries</h2>
          <div class="country-grid">${countryCards()}</div>
        </section>
        <section class="home-section" aria-labelledby="insights-title">
          ${eyebrow("What the data shows")}<h2 id="insights-title">Three stories in the data</h2>
          <div class="insight-grid">${insightCards()}</div>
        </section>
      </div>`;
  }

  function indicatorPage(indicator) {
    return shell(`
      <div class="breadcrumb"><a href="#/topics">Indicators</a><span aria-hidden="true">/</span>${indicator.topic}</div>
      <div class="page-heading">
        <h1>${indicator.name}</h1><p>${indicator.description}</p>
      </div>
      <div class="indicator-layout">
        <section class="panel indicator-chart" aria-labelledby="trend-title">
          <div class="figure-top">
            <h2 id="trend-title">${indicator.name} over time</h2>
            <div class="segmented" role="group" aria-label="Display as">
              <button type="button" data-view="chart" aria-pressed="true">Chart</button>
              <button type="button" data-view="table" aria-pressed="false">Table</button>
            </div>
          </div>
          <div id="trend-chart">
            <div class="axis-label">${indicator.unit}</div>
            ${chartMount(indicator.name + " by country and year")}
          </div>
          <div id="trend-table" hidden></div>
          <div id="trend-source">${citation(period)}</div>
          <div class="ranges">
            <label for="start-year">From <output for="start-year" id="start-value">${firstYear}</output>
              <input id="start-year" type="range" min="0" max="${latest - 1}" value="0" aria-valuetext="${firstYear}">
            </label>
            <label for="end-year">To <output for="end-year" id="end-value">${finalYear}</output>
              <input id="end-year" type="range" min="1" max="${latest}" value="${latest}" aria-valuetext="${finalYear}">
            </label>
          </div>
        </section>
        <aside class="panel indicator-side">
          <div class="figure-top"><h2>Countries</h2><span id="country-count"></span></div>
          <div id="indicator-picks" class="indicator-picks"></div>
          <div id="latest-reading" class="latest-reading" aria-live="polite"></div>
        </aside>
      </div>
      <div class="indicator-details">
        <section class="panel ranking-panel">
          <div class="figure-top"><h2>Country ranking</h2><span class="year-tag">${finalYear}</span></div>
          <p class="axis-label">${indicator.unit} · All ${countries.length} countries</p>
          <div class="chart-ranking"></div>
          ${citation(finalYear)}
        </section>
        <section class="panel measure">
          ${icon(indicator.format)}<h2>What this measures</h2><p>${indicator.detail}</p>
        </section>
      </div>
      <section class="trust">
        <h2>Sources, methodology &amp; citation</h2>
        <div class="trust-grid">
          <section><h3>Sources</h3>${citation(period)}
            <p>${external("https://data.worldbank.org/indicator/" + indicator.code, "View this indicator at the World Bank")}</p></section>
          <section><h3>Methodology</h3><p>Each point is the annual WDI value. StatAtlas displays the reported series and rounds values for display.</p>
            <p><a href="#/about">Read about the data and its limits</a></p></section>
          <section><h3>How to cite</h3><p>World Bank. World Development Indicators. “${indicator.name}” (${period}), accessed via StatAtlas.</p>
            <p>${source}</p></section>
        </div>
      </section>
      <section class="home-section"><h2>Explore country profiles</h2><div class="country-grid">${countryCards()}</div></section>`,
      "indicator-page");
  }

  function countryPage(country) {
    const cards = indicators.map(indicator => {
      const value = series(indicator, country)[latest];
      return `<article class="stat-card">
        <span class="stat-label">${indicator.name}</span>
        <strong>${format(indicator, value, true)}</strong>
        <span class="stat-unit">${indicator.unit}</span>
        ${citation(finalYear)}
      </article>`;
    }).join("");
    const trends = indicators.map(indicator => {
      const current = series(indicator, country)[latest];
      const mean = countries.reduce((sum, item) => sum + series(indicator, item)[latest], 0) / countries.length;
      const relation = current === mean ? "Matches" : current > mean ? "Above" : "Below";
      return `<article class="trend-card">
        <h3><a href="${indicatorLink(indicator)}">${indicator.name}</a></h3>
        <p>${relation} the ${countries.length}-country average of ${format(indicator, mean, true)} in ${finalYear}.</p>
        ${AtlasCharts.spark(indicator, country)}
        <div class="spark-years"><span>${firstYear}</span><span>${finalYear}</span></div>
        ${citation(period)}
      </article>`;
    }).join("");
    return shell(`
      <div class="breadcrumb"><a href="#/countries">Countries</a><span aria-hidden="true">/</span>${country.region}</div>
      <div class="page-heading country-heading">
        ${eyebrow("Country profile")}
        <h1>${country.name}</h1>
        <p>Population, health, living standards and connectivity.</p>
      </div>
      <section class="country-stats">
        <div class="section-top"><h2>Key statistics</h2><span class="year-tag">${finalYear}</span></div>
        <div class="stat-grid">${cards}</div>
      </section>
      <section class="country-trends">
        <div class="section-top"><h2>How it’s changed</h2><span class="year-tag">${period}</span></div>
        <p>Each trend compares the latest value with the simple average across the countries in this atlas.</p>
        <div class="trend-grid">${trends}</div>
      </section>`, "country-page");
  }

  function compare() {
    return shell(`
      ${eyebrow("Country comparison")}
      <div class="page-heading"><h1>Compare countries</h1><p>Put two to four countries side by side and see how their numbers have changed.</p></div>
      <section class="panel compare-pick" aria-label="Countries to compare">
        <div class="figure-top"><h2>Choose countries</h2><span id="compare-count" aria-live="polite"></span></div>
        <div id="compare-picks" class="compare-picks"></div>
      </section>
      <div class="compare-layout">
        <section class="panel compare-table-panel">
          <div class="figure-top"><h2>Latest values</h2><span class="year-tag">${finalYear}</span></div>
          <div id="compare-table"></div>
          ${citation(finalYear)}
        </section>
        <section class="panel compare-chart-panel">
          <div class="figure-top">
            <h2>Trends over time</h2>
            <label class="select-label"><span class="sr-only">Chart indicator</span>
              <select id="compare-indicator">${indicators.map(indicator =>
                `<option value="${indicator.slug}" ${indicator === life ? "selected" : ""}>${indicator.name}</option>`).join("")}</select>
            </label>
          </div>
          <div class="axis-label" id="compare-unit"></div>
          ${chartMount("Selected indicator by country and year")}
          <div id="compare-legend" class="legend"></div>
          ${citation(period)}
        </section>
      </div>`, "compare-page");
  }

  function about() {
    return shell(`
      ${eyebrow("About the atlas")}
      <div class="page-heading"><h1>About StatAtlas</h1><p>StatAtlas brings together national statistics so you can look up a country, compare countries, or follow an indicator over time.</p></div>
      <div class="about-grid">
        <section class="panel"><h2>Data sources</h2>
          <p>StatAtlas uses annual figures for ${countries.length} countries and ${indicators.length} indicators from ${firstYear} through ${finalYear}.</p>
          ${citation(period)}
          <p>${source}.</p>
          <p>${external(wdi, "Browse World Development Indicators")}</p></section>
        <section class="panel"><h2>Methodology</h2>
          <p>Charts connect the annual values published by the World Bank. StatAtlas does no modelling, forecasting or gap-filling. The supplied series cover every year shown.</p>
          <p>Country comparisons use an unweighted average of the ${countries.length} countries. Figures are rounded for display.</p></section>
        <section class="panel"><h2>Limits</h2>
          <p>The countries in this atlas are a selection. Their average is specific to this group. National averages can hide differences within a country.</p>
          <p>The World Bank can revise historical figures. GDP per capita in current international dollars is adjusted for differences in local prices across countries, and reflects price changes over time.</p></section>
        <section class="panel"><h2>How to cite</h2>
          <p>World Bank. World Development Indicators, ${period}. Retrieved 28 November 2026. Accessed via StatAtlas.</p>
          <p>Include the indicator name, country or countries, and years you used.</p></section>
      </div>`, "about-page");
  }

  return { home, indicatorPage, countryPage, compare, about, indicatorLink, countryLink, citation, legend, life, japan };
})();
