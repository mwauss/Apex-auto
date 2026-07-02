import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

interface D3RadialGaugeProps {
  score: number;
}

export const D3RadialGauge: React.FC<D3RadialGaugeProps> = ({ score }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 64;
    const height = 38;
    const innerRadius = 19;
    const outerRadius = 25;

    const g = svg
      .append('g')
      .attr('transform', `translate(${width / 2}, ${height - 3})`);

    // Clamp score strictly between 50 and 100
    const clampedScore = Math.max(50, Math.min(100, score));

    // Scale for mapping safety score (50-100) to angle in radians (-PI/2 to PI/2)
    const scale = d3.scaleLinear()
      .domain([50, 100])
      .range([-Math.PI / 2, Math.PI / 2]);

    const targetAngle = scale(clampedScore);

    // Background Arc Tracker (full semi-circle)
    const backgroundArc = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(outerRadius)
      .startAngle(-Math.PI / 2)
      .endAngle(Math.PI / 2)
      .cornerRadius(2);

    g.append('path')
      .attr('d', backgroundArc as any)
      .attr('fill', '#1c243a')
      .attr('opacity', 0.65);

    // Determine color style based on score value
    let color = '#00e5a0'; // high safety (emerald)
    if (clampedScore < 75) {
      color = '#f43f5e'; // low safety (rose)
    } else if (clampedScore < 85) {
      color = '#fbbf24'; // medium safety (amber)
    }

    // Foreground Filled Arc (animated to target safety score)
    const foregroundArc = d3.arc()
      .innerRadius(innerRadius)
      .outerRadius(outerRadius)
      .startAngle(-Math.PI / 2)
      .cornerRadius(2);

    const path = g.append('path')
      .datum({ endAngle: -Math.PI / 2 })
      .attr('fill', color)
      .style('filter', `drop-shadow(0 0 2px ${color}80)`);

    path.transition()
      .duration(700)
      .ease(d3.easeQuadOut)
      .attrTween('d', function(d: any) {
        const interpolate = d3.interpolate(d.endAngle, targetAngle);
        return function(t: number) {
          d.endAngle = interpolate(t);
          return foregroundArc(d as any) || '';
        };
      });

    // Needle Pointer Group
    const needleGroup = g.append('g');

    // Draw central pivot point pin
    needleGroup.append('circle')
      .attr('cx', 0)
      .attr('cy', 0)
      .attr('r', 3)
      .attr('fill', '#ffffff')
      .attr('stroke', color)
      .attr('stroke-width', 1)
      .style('filter', 'drop-shadow(0 1px 1px rgba(0,0,0,0.4))');

    // Convert target angle to degrees for SVG line rotation
    const angleDegrees = (targetAngle * 180) / Math.PI;

    // Draw sweeping needle line
    const needleLine = needleGroup.append('line')
      .attr('x1', 0)
      .attr('y1', 0)
      .attr('x2', 0)
      .attr('y2', -(outerRadius - 2))
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5)
      .attr('stroke-linecap', 'round');

    // Smooth sweeping transition for needle
    needleLine
      .attr('transform', `rotate(-90)`)
      .transition()
      .duration(700)
      .ease(d3.easeQuadOut)
      .attr('transform', `rotate(${angleDegrees})`);

    // Subtle dotted tick lines on outer perimeter for a gauge look
    const ticks = [50, 62.5, 75, 87.5, 100];
    ticks.forEach(tVal => {
      const tAngle = scale(tVal);
      const x1 = Math.cos(tAngle - Math.PI / 2) * (outerRadius + 1.5);
      const y1 = Math.sin(tAngle - Math.PI / 2) * (outerRadius + 1.5);
      const x2 = Math.cos(tAngle - Math.PI / 2) * (outerRadius + 3.5);
      const y2 = Math.sin(tAngle - Math.PI / 2) * (outerRadius + 3.5);

      g.append('line')
        .attr('x1', x1)
        .attr('y1', y1)
        .attr('x2', x2)
        .attr('y2', y2)
        .attr('stroke', tVal === 75 ? '#8f9bb3' : '#4a5568')
        .attr('stroke-width', 0.8)
        .attr('opacity', 0.5);
    });

  }, [score]);

  return (
    <div className="flex items-center justify-center shrink-0 select-none" title={`Safety Score: ${score}%`}>
      <svg
        ref={svgRef}
        width="64"
        height="38"
        className="overflow-visible"
      />
    </div>
  );
};
