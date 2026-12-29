(function () {
  var root = document.getElementById('data-constellation');
  if (!root) return;

  var canvas = root.querySelector('canvas');
  var context = canvas.getContext('2d');
  var tooltip = root.querySelector('.constellation-tooltip');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var width = 0;
  var height = 0;
  var scale = 1;
  var pointer = { x: -1000, y: -1000, inside: false };
  var active = true;
  var frame = 0;
  var start = performance.now();

  var groups = [
    { name: 'Source systems', x: .13, y: .34, color: '#6de8d0' },
    { name: 'Processing + ETL', x: .39, y: .68, color: '#74c9e8' },
    { name: 'Lakehouse + warehouse', x: .66, y: .29, color: '#80e4d2' },
    { name: 'Analytics + applications', x: .88, y: .66, color: '#9aaaff' }
  ];
  var nodes = [];
  var edges = [];

  groups.forEach(function (group, groupIndex) {
    var hub = { x: group.x, y: group.y, group: groupIndex, hub: true, radius: 3.5 };
    group.hub = nodes.length;
    nodes.push(hub);

    for (var i = 0; i < 12; i++) {
      var ringCount = i < 7 ? 7 : 5;
      var ringIndex = i < 7 ? i : i - 7;
      var angle = (Math.PI * 2 * ringIndex / ringCount) + groupIndex * .57 + (i < 7 ? 0 : .19);
      var radius = i < 7 ? .052 + (i % 2) * .016 : .105 + (i % 3) * .012;
      nodes.push({
        x: group.x + Math.cos(angle) * radius,
        y: group.y + Math.sin(angle) * radius * .77,
        group: groupIndex,
        hub: false,
        radius: i % 3 === 0 ? 2.5 : 1.65
      });
      edges.push({ a: group.hub, b: nodes.length - 1, seed: i * .71 + groupIndex, flow: i % 2 === 0 });
      if (i > 0) edges.push({ a: nodes.length - 2, b: nodes.length - 1, seed: i * 1.27 + groupIndex, flow: i === 2 || i === 5 });
    }
    edges.push({ a: nodes.length - 1, b: group.hub + 1, seed: groupIndex * 2.1, flow: true });
  });

  [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]].forEach(function (pair, index) {
    edges.push({ a: groups[pair[0]].hub, b: groups[pair[1]].hub, seed: 3.2 + index * 1.8, flow: true, bridge: true });
  });

  function resize() {
    var bounds = root.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw(performance.now());
  }

  function displaced(node) {
    var x = node.x * width;
    var y = node.y * height;
    if (pointer.inside) {
      var dx = x - pointer.x;
      var dy = y - pointer.y;
      var distance = Math.sqrt(dx * dx + dy * dy) || 1;
      var reach = Math.max(0, 1 - distance / 135);
      var push = reach * reach * 17;
      x += dx / distance * push;
      y += dy / distance * push;
    }
    return { x: x, y: y };
  }

  function curveFor(edge) {
    var a = displaced(nodes[edge.a]);
    var b = displaced(nodes[edge.b]);
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var length = Math.sqrt(dx * dx + dy * dy) || 1;
    var bend = (edge.bridge ? .12 : .08) * length * Math.sin(edge.seed * 1.31);
    var px = -dy / length * bend;
    var py = dx / length * bend;
    return {
      a: a,
      b: b,
      c1: { x: a.x + dx * .33 + px, y: a.y + dy * .33 + py },
      c2: { x: a.x + dx * .67 + px, y: a.y + dy * .67 + py }
    };
  }

  function bezier(curve, t) {
    var u = 1 - t;
    return {
      x: u * u * u * curve.a.x + 3 * u * u * t * curve.c1.x + 3 * u * t * t * curve.c2.x + t * t * t * curve.b.x,
      y: u * u * u * curve.a.y + 3 * u * u * t * curve.c1.y + 3 * u * t * t * curve.c2.y + t * t * t * curve.b.y
    };
  }

  function draw(now) {
    context.clearRect(0, 0, width, height);
    var elapsed = reducedMotion ? 0 : (now - start) / 1000;

    edges.forEach(function (edge, index) {
      var curve = curveFor(edge);
      context.beginPath();
      context.moveTo(curve.a.x, curve.a.y);
      context.bezierCurveTo(curve.c1.x, curve.c1.y, curve.c2.x, curve.c2.y, curve.b.x, curve.b.y);
      context.strokeStyle = edge.bridge ? 'rgba(111, 198, 208, .17)' : 'rgba(145, 181, 209, .14)';
      context.lineWidth = edge.bridge ? 1 : .8;
      context.stroke();

      if (edge.flow) {
        var phase = (elapsed * (.105 + (index % 4) * .012) + (edge.seed % 1)) % 1;
        var point = bezier(curve, phase);
        context.beginPath();
        context.fillStyle = edge.bridge ? 'rgba(154, 170, 255, .8)' : 'rgba(116, 239, 214, .82)';
        context.shadowColor = edge.bridge ? '#9aaaff' : '#54e0c0';
        context.shadowBlur = 9;
        context.arc(point.x, point.y, edge.bridge ? 1.7 : 1.35, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
      }
    });

    nodes.forEach(function (node) {
      var point = displaced(node);
      var color = groups[node.group].color;
      if (node.hub) {
        context.beginPath();
        context.arc(point.x, point.y, 10, 0, Math.PI * 2);
        context.strokeStyle = node.group === 3 ? 'rgba(154,170,255,.3)' : 'rgba(116,232,208,.3)';
        context.lineWidth = 1;
        context.stroke();
      }
      context.beginPath();
      context.fillStyle = color;
      context.globalAlpha = node.hub ? .95 : .58;
      context.arc(point.x, point.y, node.radius, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    });

  }

  function animate(now) {
    draw(now);
    if (!reducedMotion && active) frame = window.requestAnimationFrame(animate);
  }

  function nearestGroup(x, y) {
    var closest = null;
    var distance = Infinity;
    groups.forEach(function (group) {
      var dx = x - group.x * width;
      var dy = y - group.y * height;
      var next = Math.sqrt(dx * dx + dy * dy);
      if (next < distance) {
        closest = group;
        distance = next;
      }
    });
    return distance < 43 ? closest : null;
  }

  root.addEventListener('pointermove', function (event) {
    var bounds = root.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.inside = true;
    var group = nearestGroup(pointer.x, pointer.y);
    if (group) {
      tooltip.textContent = group.name;
      tooltip.style.left = Math.min(width - 145, Math.max(0, pointer.x + 8)) + 'px';
      tooltip.style.top = Math.max(18, Math.min(height - 18, pointer.y)) + 'px';
      tooltip.classList.add('is-visible');
    } else {
      tooltip.classList.remove('is-visible');
    }
    if (reducedMotion) draw(performance.now());
  });

  root.addEventListener('pointerleave', function () {
    pointer.inside = false;
    tooltip.classList.remove('is-visible');
    if (reducedMotion) draw(performance.now());
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(root);
  else window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window && !reducedMotion) {
    new IntersectionObserver(function (entries) {
      var visible = entries[0].isIntersecting;
      if (visible && !active) {
        active = true;
        start = performance.now();
        frame = window.requestAnimationFrame(animate);
      } else if (!visible && active) {
        active = false;
        window.cancelAnimationFrame(frame);
      }
    }, { threshold: .05 }).observe(root);
  }

  resize();
  if (!reducedMotion) frame = window.requestAnimationFrame(animate);
})();
