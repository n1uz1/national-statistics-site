// Responsive SVG graphics, chart scales and point inspection.
const AtlasCharts = (() => {
  const { years } = AtlasData;
  const { series, format } = AtlasValues;
  const accent = "#bf5012";
  const renders = new WeakMap();
  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const chart = renders.get(target);
      if (chart && target.clientWidth !== chart.width) chart.draw();
    }
  });

  function mount(element, paint) {
    const chart = {
      width: 0,
      draw() {
        chart.width = element.clientWidth;
        if (chart.width) paint(chart.width);
      }
    };
    renders.set(element, chart);
    observer.observe(element);
    chart.draw();
  }

  function bounds(values) {
    const low = Math.min(...values);
    const high = Math.max(...values);
    const magnitude = 10 ** Math.floor(Math.log10((high - low || 1) / 4));
    const step = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= (high - low || 1) / 4) * magnitude;
    const min = Math.floor(low / step) * step;
    const max = Math.ceil(high / step) * step;
    const count = Math.max(1, Math.round((max - min) / step));
    return { min, max: min + count * step, ticks: Array.from({ length: count + 1 }, (_, i) => min + i * step) };
  }

  function line(element, { indicator, countries, emphasis, start = 0, end = years.length - 1, height, scale = countries }) {
    mount(element, width => {
      const narrow = width < 440;
      const plotHeight = height ?? (narrow ? 242 : 272);
      const left = narrow ? 44 : 52;
      const right = width - 13;
      const top = 10;
      const bottom = plotHeight - 29;
      const domain = bounds(scale.flatMap(country => series(indicator, country).slice(start, end + 1)));
      const x = index => left + (index - start) * (right - left) / (end - start);
      const y = value => bottom - (value - domain.min) * (bottom - top) / (domain.max - domain.min);
      const position = (index, value) => `${x(index).toFixed(2)},${y(value).toFixed(2)}`;
      const count = Math.min(narrow ? 4 : 6, end - start + 1);
      const ticks = start === 0 && end === years.length - 1
        ? (narrow ? [0, 8, 16, 24] : [0, 5, 10, 15, 20, 24])
        : Array.from({ length: count }, (_, i) => start + Math.round(i * (end - start) / (count - 1)));
      const horizontal = domain.ticks.map(tick => `
        <line class="gridline" x1="${left}" x2="${right}" y1="${y(tick)}" y2="${y(tick)}"/>
        <text x="${left - 8}" y="${y(tick) + 4}" text-anchor="end">${format(indicator, tick, true).replace(/\.0(?=%?$)/, "")}</text>`).join("");
      const vertical = ticks.map(index => `
        <line class="gridline vertical" x1="${x(index)}" x2="${x(index)}" y1="${top}" y2="${bottom}"/>
        <text x="${x(index)}" y="${plotHeight - 7}" text-anchor="${index === end ? "end" : "middle"}">${years[index]}</text>`).join("");
      const ordered = countries.filter(country => country !== emphasis).concat(countries.includes(emphasis) ? [emphasis] : []);
      const paths = ordered.map(country => {
        const points = series(indicator, country).slice(start, end + 1);
        const color = country === emphasis ? accent : country.color;
        const weight = country === emphasis ? 3 : 1.9;
        return `<polyline points="${points.map((value, i) => position(i + start, value)).join(" ")}"
          fill="none" stroke="${color}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="${right}" cy="${y(points.at(-1))}" r="${country === emphasis ? 3.8 : 2.5}" fill="${color}"/>`;
      }).join("");
      element.innerHTML = `
        <svg class="plot" viewBox="0 0 ${width} ${plotHeight}" aria-hidden="true">
          ${horizontal}${vertical}${paths}
          <line class="cursor-line" y1="${top}" y2="${bottom}" visibility="hidden"/>
          <g class="cursor-points"></g>
          <rect class="hit-area" x="${left}" y="0" width="${right - left}" height="${bottom}" fill="transparent"/>
        </svg>
        <div class="chart-tooltip" aria-live="polite" hidden></div>`;
      const surface = element.querySelector(".hit-area");
      const line = element.querySelector(".cursor-line");
      const dots = element.querySelector(".cursor-points");
      const tooltip = element.querySelector(".chart-tooltip");
      let current = end;

      function show(index) {
        current = Math.max(start, Math.min(end, index));
        const marker = x(current);
        line.setAttribute("x1", marker);
        line.setAttribute("x2", marker);
        line.setAttribute("visibility", "visible");
        const readings = ordered.map(country => ({
          country, value: series(indicator, country)[current], color: country === emphasis ? accent : country.color
        })).sort((a, b) => b.value - a.value);
        dots.innerHTML = readings.map(({ value, color }) =>
          `<circle cx="${marker}" cy="${y(value)}" r="3.5" fill="${color}" stroke="white"/>`).join("");
        tooltip.innerHTML = `<strong>${years[current]}</strong>${readings.map(({ country, value, color }) =>
          `<span><i style="--country:${color}"></i>${country.name}<b>${format(indicator, value)}</b></span>`).join("")}`;
        tooltip.hidden = false;
        const tooltipLeft = marker + tooltip.offsetWidth + 14 > width ? marker - tooltip.offsetWidth - 12 : marker + 12;
        tooltip.style.left = Math.max(0, tooltipLeft) + "px";
      }

      function hide() {
        tooltip.hidden = true;
        line.setAttribute("visibility", "hidden");
        dots.replaceChildren();
      }

      surface.onpointermove = event => {
        const rect = surface.getBoundingClientRect();
        show(start + Math.round((event.clientX - rect.left) / rect.width * (end - start)));
      };
      element.onpointerleave = () => {
        if (document.activeElement !== element) hide();
      };
      element.onfocus = () => show(current);
      element.onblur = hide;
      element.onkeydown = event => {
        const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: start, End: end }[event.key];
        if (event.key === "Escape") hide();
        if (target === undefined) return;
        event.preventDefault();
        show(target);
      };
    });
  }

  function ranking(element, indicator, countries, index, emphasis) {
    mount(element, width => {
      const narrow = width < 460;
      const rows = countries.map(country => ({ country, value: series(indicator, country)[index] }))
        .sort((a, b) => b.value - a.value);
      const top = 3;
      const rowHeight = narrow ? 34 : 33;
      const height = rows.length * rowHeight + top;
      const left = narrow ? 114 : 146;
      const available = Math.max(28, width - left - (narrow ? 75 : 100));
      const lines = rows.map(({ country, value }, i) => {
        const y = top + i * rowHeight;
        const barWidth = Math.max(1, available * value / rows[0].value);
        const color = country === emphasis ? accent : country.color;
        return `<text x="0" y="${y + 18}">${country.name}</text>
          <rect x="${left}" y="${y + 5}" width="${available}" height="16" fill="#eaece6" rx="3"/>
          <rect x="${left}" y="${y + 5}" width="${barWidth}" height="16" fill="${color}" rx="3"/>
          <text class="bar-value" x="${left + barWidth + 7}" y="${y + 18}">${format(indicator, value, true)}</text>`;
      }).join("");
      element.innerHTML = `<svg class="plot ranking-plot" viewBox="0 0 ${width} ${height}" role="img"
        aria-label="${rows.map(({ country, value }) => country.name + " " + format(indicator, value, true)).join(", ")}">${lines}</svg>`;
    });
  }

  function spark(indicator, country) {
    const points = series(indicator, country);
    const low = Math.min(...points);
    const high = Math.max(...points);
    const width = 240;
    const lastX = 235;
    const y = value => 53 - (value - low) * 44 / (high - low || 1);
    const path = points.map((value, index) => `${(5 + index * (lastX - 5) / (points.length - 1)).toFixed(2)},${y(value).toFixed(2)}`).join(" ");
    return `<svg class="spark" viewBox="0 0 ${width} 62" role="img"
        aria-label="${country.name}, ${indicator.name}, ${years[0]}: ${format(indicator, points[0], true)}; ${years.at(-1)}: ${format(indicator, points.at(-1), true)}">
      <path class="spark-grid" d="M5 12H235M5 32H235M5 53H235"/>
      <polygon points="5,56 ${path} ${lastX},56" fill="currentColor" opacity=".09"/>
      <polyline points="${path}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${lastX}" cy="${y(points.at(-1))}" r="3.4" fill="currentColor"/>
    </svg>`;
  }

  return { line, ranking, spark, clear: () => observer.disconnect(), accent };
})();
