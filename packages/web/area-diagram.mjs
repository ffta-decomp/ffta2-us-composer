function flatDiagram(radius, includesCenter, name, tone) {
  const plot = document.createElement('figure'), canvas = document.createElement('div');
  const grid = document.createElement('div'), caption = document.createElement('figcaption');
  const side = Math.max(3, 2 * radius + 1);
  const middle = Math.floor(side / 2);
  plot.className = 'area-plot';
  canvas.className = 'area-canvas';
  grid.className = 'area-grid';
  grid.dataset.tone = tone;
  grid.style.setProperty('--side', side);
  grid.setAttribute('aria-hidden', 'true');
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const tile = document.createElement('span');
      const distance = Math.abs(x-middle) + Math.abs(y-middle);
      if (distance <= radius && (distance > 0 || includesCenter)) tile.dataset.active = '';
      if (distance === 0) tile.dataset.center = '';
      grid.append(tile);
    }
  }
  canvas.append(grid);
  caption.textContent = name;
  plot.append(canvas,caption);
  return plot;
}

export function renderAreaDiagram(container, geometry, labels, visible) {
  container.replaceChildren();
  container.hidden = !geometry || !visible;
  if (!geometry) return;
  const title = document.createElement('h3');
  title.textContent = labels.areaDiagram;
  const plots = document.createElement('div');
  plots.className = 'area-plots';
  container.setAttribute('aria-label', labels.areaDiagram);
  if (geometry.reach !== undefined && geometry.reach <= 5) {
    plots.append(flatDiagram(geometry.reach,geometry.includesCaster,labels.selectTiles,'reach'));
  }
  plots.append(flatDiagram(geometry.radius,geometry.includesCenter,labels.effectTiles,'effect'));
  container.append(title,plots);
}
