// Hash navigation and interactive state.
(() => {
  const { countries, indicators, years } = AtlasData;
  const { format, latest, series } = AtlasValues;
  const views = AtlasViews;
  const charts = AtlasCharts;
  const content = document.getElementById("content");
  const element = id => document.getElementById(id);
  const finalYear = years[latest];
  element("edition-year").textContent = finalYear;

  function countryPicker(container, selected, minimum, maximum, emphasis, update) {
    container.innerHTML = countries.map((country, index) => `
      <label class="country-option">
        <input type="checkbox" value="${index}">
        <span class="country-option-label"><i aria-hidden="true"></i>${country.name}</span>
      </label>`).join("");
    const inputs = [...container.querySelectorAll("input")];

    function sync() {
      const highlighted = emphasis();
      for (const [index, country] of countries.entries()) {
        const input = inputs[index];
        input.checked = selected.has(country);
        input.disabled = input.checked ? selected.size <= minimum : selected.size >= maximum;
        input.parentElement.style.setProperty("--country", country === highlighted ? charts.accent : country.color);
      }
    }

    container.addEventListener("change", event => {
      const country = countries[Number(event.target.value)];
      if (event.target.checked) selected.add(country);
      else selected.delete(country);
      sync();
      update();
    });
    sync();
  }

  const selectedInOrder = selection => countries.filter(country => selection.has(country));
  const headingForCountry = country => `<th scope="col"><a href="${views.countryLink(country)}">${country.name}</a></th>`;

  function dataTable(label, head, rows) {
    return `<div class="table-scroll" tabindex="0" role="region" aria-label="${label}, scrollable table">
      <table aria-label="${label}"><thead><tr>${head}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  }

  function openIndicator(indicator) {
    const selected = new Set(countries);
    const emphasis = () => selected.has(views.japan) ? views.japan : selectedInOrder(selected)[0];
    const trend = element("trend-chart");
    const table = element("trend-table");
    const startInput = element("start-year");
    const endInput = element("end-year");
    let start = 0;
    let end = latest;
    let showTable = false;

    function update() {
      const visible = selectedInOrder(selected);
      const highlighted = emphasis();
      const date = `${years[start]}–${years[end]}`;
      element("country-count").textContent = `${visible.length} of ${countries.length}`;
      element("trend-source").innerHTML = views.citation(date);
      element("latest-reading").innerHTML = `
        <span class="mini-label">Latest shown · ${years[end]}</span>
        <div><strong>${format(indicator, series(indicator, highlighted)[end], true)}</strong><span>${indicator.unit}</span></div>
        <p>${highlighted.name}</p>${views.citation(years[end])}`;
      if (showTable) {
        const head = '<th scope="col">Year</th>' + visible.map(headingForCountry).join("");
        const rows = years.slice(start, end + 1).map((year, index) =>
          `<tr><th scope="row">${year}</th>${visible.map(country =>
            `<td>${format(indicator, series(indicator, country)[start + index])}</td>`).join("")}</tr>`);
        table.innerHTML = dataTable(`${indicator.name} (${indicator.unit}), ${date}`, head, rows);
      } else {
        charts.line(trend.querySelector(".chart-surface"), {
          indicator, countries: visible, emphasis: highlighted, start, end, scale: countries
        });
      }
    }

    function readRange() {
      start = Number(startInput.value);
      end = Number(endInput.value);
      startInput.max = end - 1;
      endInput.min = start + 1;
      for (const [input, index, label] of [[startInput, start, "start-value"], [endInput, end, "end-value"]]) {
        input.setAttribute("aria-valuetext", years[index]);
        element(label).value = years[index];
      }
      update();
    }

    startInput.addEventListener("input", readRange);
    endInput.addEventListener("input", readRange);
    const buttons = [...content.querySelectorAll("[data-view]")];
    for (const button of buttons) {
      button.addEventListener("click", () => {
        showTable = button.dataset.view === "table";
        for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
        trend.hidden = showTable;
        table.hidden = !showTable;
        update();
      });
    }
    countryPicker(element("indicator-picks"), selected, 1, countries.length, emphasis, update);
    charts.ranking(content.querySelector(".chart-ranking"), indicator, countries, latest, views.japan);
    update();
  }

  function openCompare() {
    const selected = new Set([countries[0], countries[2], views.japan]);
    const select = element("compare-indicator");
    const emphasis = () => selected.has(views.japan) ? views.japan : selectedInOrder(selected)[0];

    function updateChart() {
      const indicator = indicators.find(item => item.slug === select.value);
      const visible = selectedInOrder(selected);
      const surface = content.querySelector(".chart-surface");
      surface.setAttribute("aria-label", `${indicator.name} by country and year. Use the left and right arrow keys to inspect years.`);
      element("compare-unit").textContent = indicator.unit;
      element("compare-legend").innerHTML = views.legend(visible, emphasis());
      charts.line(surface, { indicator, countries: visible, emphasis: emphasis() });
    }

    function update() {
      const visible = selectedInOrder(selected);
      element("compare-count").textContent = `${visible.length} selected · choose 2–4`;
      const head = '<th scope="col">Indicator</th>' + visible.map(headingForCountry).join("");
      const rows = indicators.map(indicator => `
        <tr><th scope="row"><a href="${views.indicatorLink(indicator)}">${indicator.name}</a><small>${indicator.unit}</small></th>
          ${visible.map(country => `<td>${format(indicator, series(indicator, country)[latest], true)}</td>`).join("")}</tr>`);
      element("compare-table").innerHTML = dataTable(`Country comparison for ${finalYear}`, head, rows);
      updateChart();
    }

    countryPicker(element("compare-picks"), selected, 2, 4, emphasis, update);
    select.addEventListener("change", updateChart);
    update();
  }

  function route(focus = false) {
    const [, page = "", id] = location.hash.split("/");
    const indicator = page === "indicator" && indicators.find(item => item.slug === id);
    const country = page === "country" && countries.find(item => item.code === id);
    const section = page === "topics" || page === "countries" ? page : "";
    const home = !page || section;
    const active = page === "compare" || page === "about" ? page : "home";
    charts.clear();
    for (const link of document.querySelectorAll("[data-nav]")) {
      if (link.dataset.nav === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }

    if (indicator) {
      content.innerHTML = views.indicatorPage(indicator);
      openIndicator(indicator);
    } else if (country) {
      content.innerHTML = views.countryPage(country);
    } else if (page === "compare") {
      content.innerHTML = views.compare();
      openCompare();
    } else if (page === "about") {
      content.innerHTML = views.about();
    } else if (home) {
      content.innerHTML = views.home();
      charts.line(content.querySelector(".chart-surface"), {
        indicator: views.life, countries, emphasis: views.japan, height: 220
      });
    } else {
      content.innerHTML = '<div class="wrap page"><h1>Page not found</h1><p><a href="#/">Return to StatAtlas</a></p></div>';
    }

    const title = content.querySelector("h1").textContent;
    document.title = home ? "StatAtlas — Every country's numbers, in one place" : title + " · StatAtlas";
    if (focus) content.focus({ preventScroll: true });
    if (section) element(section).scrollIntoView();
    else window.scrollTo(0, 0);
  }

  document.querySelector(".skip-link").addEventListener("click", event => {
    event.preventDefault();
    content.focus();
    content.scrollIntoView();
  });
  window.addEventListener("hashchange", () => route(true));
  route();
})();
