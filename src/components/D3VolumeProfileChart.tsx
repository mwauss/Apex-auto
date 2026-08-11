import React, { useEffect, useRef, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { Activity, Award, Flame, Calendar, Clock, BarChart3, TrendingUp, TrendingDown } from 'lucide-react';

interface D3VolumeProfileChartProps {
  activeSymbol: string;
  currentPrice: number;
  decimals?: number;
  priceHistory: number[];
}

interface TickData {
  time: Date;
  timeLabel: string;
  price: number;
  volume: number;
  direction: 'bullish' | 'bearish';
}

export const D3VolumeProfileChart: React.FC<D3VolumeProfileChartProps> = ({
  activeSymbol,
  currentPrice,
  decimals = 2,
  priceHistory,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  
  // Real-time tick session states
  const [ticks, setTicks] = useState<TickData[]>([]);
  const [currentSymbol, setCurrentSymbol] = useState<string>('');
  const [brushedRange, setBrushedRange] = useState<[Date, Date] | null>(null);
  
  // Hover tooltip details
  const [hoveredBin, setHoveredBin] = useState<{
    priceMin: number;
    priceMax: number;
    volume: number;
    bullishVolume: number;
    bearishVolume: number;
    isPoc: boolean;
  } | null>(null);

  // Clear brushed range when symbol transitions
  useEffect(() => {
    setBrushedRange(null);
  }, [activeSymbol]);

  const lastTickPriceRef = useRef<number>(currentPrice);

  // Re-seed history on asset switch
  useEffect(() => {
    if (!activeSymbol || !currentPrice) return;
    
    const seedHistory = () => {
      const n = 120;
      const now = new Date();
      
      // Determine baseline array of prices
      const historyPrices = priceHistory && priceHistory.length > 0 ? priceHistory : [currentPrice];
      const k = historyPrices.length;
      
      // Build an array of exactly 120 elements ending in historyPrices
      const tempPrices = new Array(n);
      const preCount = n - k;
      
      // Fill parent's real-time prices at the end
      for (let i = 0; i < k; i++) {
        tempPrices[preCount + i] = historyPrices[i];
      }
      
      // Seed backward walk starting from historyPrices[0] to create a continuous curve
      const startVal = historyPrices[0];
      tempPrices[preCount] = startVal;
      
      for (let i = preCount - 1; i >= 0; i--) {
        const stepNoise = (Math.random() - 0.495) * (startVal * 0.0012);
        const macroTrend = Math.sin(i * 0.07) * (startVal * 0.00025);
        tempPrices[i] = tempPrices[i + 1] + stepNoise + macroTrend;
      }
      
      // Build dates backwards (5 minutes interval per tick)
      const tempTimes = new Array(n);
      tempTimes[n - 1] = now;
      for (let i = n - 2; i >= 0; i--) {
        tempTimes[i] = new Date(tempTimes[i + 1].getTime() - 5 * 60 * 1000);
      }
      
      // Map to structured TickData
      const generatedTicks: TickData[] = [];
      for (let i = 0; i < n; i++) {
        const price = tempPrices[i];
        const prevPrice = i > 0 ? tempPrices[i - 1] : price;
        
        let direction: 'bullish' | 'bearish' = 'bullish';
        if (price > prevPrice) {
          direction = 'bullish';
        } else if (price < prevPrice) {
          direction = 'bearish';
        } else {
          direction = Math.random() > 0.5 ? 'bullish' : 'bearish';
        }
        
        // Volume logic (realistic morning/afternoon activity curves)
        let baseVolume = Math.floor(130 + Math.sin(i * 0.08) * 45 + Math.random() * 70);
        if (i % 20 === 0) baseVolume += 140; // Simulated news spike
        
        generatedTicks.push({
          time: tempTimes[i],
          timeLabel: d3.timeFormat('%H:%M:%S')(tempTimes[i]),
          price,
          volume: baseVolume,
          direction
        });
      }
      
      setTicks(generatedTicks);
      setCurrentSymbol(activeSymbol);
      lastTickPriceRef.current = currentPrice;
    };

    if (activeSymbol !== currentSymbol || ticks.length === 0) {
      seedHistory();
    }
  }, [activeSymbol, currentSymbol]);

  // Dynamically append new parent live ticks to the scrolling window
  useEffect(() => {
    if (!currentPrice || !activeSymbol || activeSymbol !== currentSymbol) return;
    
    if (Math.abs(lastTickPriceRef.current - currentPrice) < 0.00001) return; // Ignore identical prices
    
    const now = new Date();
    const direction = currentPrice >= lastTickPriceRef.current ? 'bullish' : 'bearish';
    const baseVolume = Math.floor(110 + Math.random() * 160);
    lastTickPriceRef.current = currentPrice;
    
    const newTick: TickData = {
      time: now,
      timeLabel: d3.timeFormat('%H:%M:%S')(now),
      price: currentPrice,
      volume: baseVolume,
      direction
    };
    
    setTicks(prev => [...prev.slice(1), newTick]);
  }, [currentPrice, activeSymbol, currentSymbol]);

  // Filter ticks based on brushed range
  const filteredTicks = useMemo(() => {
    if (!brushedRange) return ticks;
    const [start, end] = brushedRange;
    return ticks.filter(t => t.time >= start && t.time <= end);
  }, [ticks, brushedRange]);

  // Compute 12-binned volume profile with order-flow splits
  const profileData = useMemo(() => {
    if (filteredTicks.length === 0) {
      return { bins: [], pocPrice: currentPrice, totalVolume: 0, totalBullishVolume: 0, totalBearishVolume: 0 };
    }

    const prices = filteredTicks.map(t => t.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;
    
    const binCount = 12;
    const binSize = priceRange === 0 ? 0.001 : priceRange / binCount;
    
    const bins = Array.from({ length: binCount }).map((_, i) => {
      const pMin = minPrice + i * binSize;
      const pMax = pMin + binSize;
      return {
        priceMin: pMin,
        priceMax: pMax,
        volume: 0,
        bullishVolume: 0,
        bearishVolume: 0,
        isPoc: false,
      };
    });

    // Distribute tick volumes into order-flow subcategories
    filteredTicks.forEach((tick) => {
      let binIndex = Math.floor((tick.price - minPrice) / binSize);
      if (binIndex >= binCount) binIndex = binCount - 1;
      if (binIndex < 0) binIndex = 0;
      
      if (tick.direction === 'bullish') {
        bins[binIndex].bullishVolume += tick.volume;
      } else {
        bins[binIndex].bearishVolume += tick.volume;
      }
      bins[binIndex].volume += tick.volume;
    });

    // Point of Control (POC) calculation
    let maxVol = 0;
    let pocIndex = 0;
    bins.forEach((bin, idx) => {
      if (bin.volume > maxVol) {
        maxVol = bin.volume;
        pocIndex = idx;
      }
    });

    if (bins[pocIndex] && maxVol > 0) {
      bins[pocIndex].isPoc = true;
    }

    const totalVolume = bins.reduce((sum, b) => sum + b.volume, 0);
    const totalBullishVolume = bins.reduce((sum, b) => sum + b.bullishVolume, 0);
    const totalBearishVolume = bins.reduce((sum, b) => sum + b.bearishVolume, 0);
    const pocPrice = bins[pocIndex] ? (bins[pocIndex].priceMin + bins[pocIndex].priceMax) / 2 : currentPrice;

    return { bins, pocPrice, totalVolume, totalBullishVolume, totalBearishVolume };
  }, [filteredTicks, currentPrice]);

  // Overall statistics for the selected time slot
  const sessionStats = useMemo(() => {
    if (filteredTicks.length === 0) return null;
    const startTime = filteredTicks[0].time;
    const endTime = filteredTicks[filteredTicks.length - 1].time;
    
    const totalVol = profileData.totalVolume;
    const bullVol = profileData.totalBullishVolume;
    const bearVol = profileData.totalBearishVolume;
    
    const bullPct = totalVol > 0 ? Math.round((bullVol / totalVol) * 100) : 50;
    const bearPct = totalVol > 0 ? Math.round((bearVol / totalVol) * 100) : 50;
    
    return {
      startTime,
      endTime,
      bullPct,
      bearPct,
      sentiment: bullVol > bearVol ? 'BULLISH_ACCUMULATION' : bearVol > bullVol ? 'BEARISH_DISTRIBUTION' : 'EQUILIBRIUM'
    };
  }, [filteredTicks, profileData]);

  // Main D3 Rendering effect
  useEffect(() => {
    if (!svgRef.current || !containerRef.current || ticks.length === 0) return;

    const width = containerRef.current.clientWidth || 450;
    const height = 240; // Generous space to host both Profile & brushed Timeline
    const margin = { top: 10, right: 15, bottom: 25, left: 55 };

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    svg.selectAll('*').remove();

    const chartWidth = width - margin.left - margin.right;
    const profileHeight = 130;
    const gap = 35;
    const timelineHeight = 45;

    // Defs creation for stunning gradients
    const defs = svg.append('defs');

    // 1. Bullish Buy Gradient
    const bullGrad = defs.append('linearGradient')
      .attr('id', 'bull-gradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '100%').attr('y2', '0%');
    bullGrad.append('stop').attr('offset', '0%').attr('stop-color', '#10b981').attr('stop-opacity', 0.25);
    bullGrad.append('stop').attr('offset', '100%').attr('stop-color', '#34d399').attr('stop-opacity', 0.55);

    // 2. Bearish Sell Gradient
    const bearGrad = defs.append('linearGradient')
      .attr('id', 'bear-gradient')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '100%').attr('y2', '0%');
    bearGrad.append('stop').attr('offset', '0%').attr('stop-color', '#f43f5e').attr('stop-opacity', 0.25);
    bearGrad.append('stop').attr('offset', '100%').attr('stop-color', '#fb7185').attr('stop-opacity', 0.55);

    // 3. POC Glow Outline Gradient
    const pocGlow = defs.append('linearGradient')
      .attr('id', 'poc-glow-grad')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '100%').attr('y2', '0%');
    pocGlow.append('stop').attr('offset', '0%').attr('stop-color', '#eab308').attr('stop-opacity', 0.15);
    pocGlow.append('stop').attr('offset', '100%').attr('stop-color', '#eab308').attr('stop-opacity', 0.45);

    // 4. Timeline area gradient
    const timelineAreaGrad = defs.append('linearGradient')
      .attr('id', 'timeline-area-grad')
      .attr('x1', '0%').attr('y1', '0%')
      .attr('x2', '0%').attr('y2', '100%');
    timelineAreaGrad.append('stop').attr('offset', '0%').attr('stop-color', '#6366f1').attr('stop-opacity', 0.25);
    timelineAreaGrad.append('stop').attr('offset', '100%').attr('stop-color', '#6366f1').attr('stop-opacity', 0.0);

    // Main Group Containers
    const gProfile = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    const gTimeline = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top + profileHeight + gap})`);

    // ==========================================
    // 1. RENDERING VOLUME PROFILE (TOP)
    // ==========================================
    
    // Y Scale: Price binned intervals (0 index is bottom, 11 index is top)
    const yScale = d3.scaleBand()
      .domain(profileData.bins.map((_, i) => i.toString()))
      .range([profileHeight, 0])
      .padding(0.12);

    // X Scale: Horizontal volume width
    const maxVolume = d3.max(profileData.bins, d => d.volume) || 100;
    const xScale = d3.scaleLinear()
      .domain([0, maxVolume * 1.05])
      .range([0, chartWidth]);

    // D3 Grid lines
    gProfile.append('g')
      .attr('class', 'grid')
      .attr('transform', `translate(0, ${profileHeight})`)
      .call(
        d3.axisBottom(xScale)
          .ticks(5)
          .tickSize(-profileHeight)
          .tickFormat(() => '')
      )
      .selectAll('.tick line')
      .attr('stroke', '#ffffff03')
      .attr('stroke-dasharray', '2,2');

    // Horizontal bars rendering (Stacked Order Flow segments)
    const binGroups = gProfile.selectAll('.vol-bin-group')
      .data(profileData.bins)
      .enter()
      .append('g')
      .attr('class', 'vol-bin-group');

    // Emerald Buy Segment (Starts at 0)
    binGroups.append('rect')
      .attr('class', 'buy-seg')
      .attr('x', 0)
      .attr('y', (_, i) => yScale(i.toString()) || 0)
      .attr('height', yScale.bandwidth())
      .attr('rx', 1.5)
      .attr('fill', 'url(#bull-gradient)')
      .attr('stroke', '#10b981')
      .attr('stroke-opacity', 0.15)
      .attr('width', 0) // Animate
      .transition()
      .duration(400)
      .delay((_, i) => i * 15)
      .attr('width', d => xScale(d.bullishVolume));

    // Rose Sell Segment (Starts at the end of the Buy segment)
    binGroups.append('rect')
      .attr('class', 'sell-seg')
      .attr('x', d => xScale(d.bullishVolume))
      .attr('y', (_, i) => yScale(i.toString()) || 0)
      .attr('height', yScale.bandwidth())
      .attr('rx', 1.5)
      .attr('fill', 'url(#bear-gradient)')
      .attr('stroke', '#f43f5e')
      .attr('stroke-opacity', 0.15)
      .attr('width', 0) // Animate
      .transition()
      .duration(400)
      .delay((_, i) => i * 15)
      .attr('width', d => xScale(d.bearishVolume));

    // Glow Outline / POC Boundary border wrapper
    binGroups.append('rect')
      .attr('class', 'outline-seg')
      .attr('x', 0)
      .attr('y', (_, i) => yScale(i.toString()) || 0)
      .attr('height', yScale.bandwidth())
      .attr('width', d => xScale(d.volume))
      .attr('fill', 'transparent')
      .attr('stroke', d => d.isPoc ? '#eab308' : 'transparent')
      .attr('stroke-width', d => d.isPoc ? 1.5 : 0)
      .attr('rx', 2);

    // Floating POC indicator label inside bar
    binGroups.filter(d => d.isPoc).append('text')
      .attr('x', d => Math.max(10, xScale(d.volume) - 26))
      .attr('y', (_, i) => (yScale(i.toString()) || 0) + yScale.bandwidth() / 2 + 3)
      .attr('fill', '#eab308')
      .attr('font-size', '6.5px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'black')
      .text('★ POC');

    // Capture hovers with an invisible full-width interactive panel
    binGroups.append('rect')
      .attr('class', 'hover-panel')
      .attr('x', 0)
      .attr('y', (_, i) => yScale(i.toString()) || 0)
      .attr('width', chartWidth)
      .attr('height', yScale.bandwidth())
      .attr('fill', 'transparent')
      .style('cursor', 'pointer')
      .on('mouseover', function(event, d) {
        d3.select(this.parentNode as any).select('.outline-seg')
          .attr('stroke', d.isPoc ? '#eab308' : '#818cf8')
          .attr('stroke-width', 1.5);
        
        setHoveredBin({
          priceMin: d.priceMin,
          priceMax: d.priceMax,
          volume: d.volume,
          bullishVolume: d.bullishVolume,
          bearishVolume: d.bearishVolume,
          isPoc: d.isPoc
        });
      })
      .on('mouseout', function(event, d) {
        d3.select(this.parentNode as any).select('.outline-seg')
          .attr('stroke', d.isPoc ? '#eab308' : 'transparent')
          .attr('stroke-width', d.isPoc ? 1.5 : 0);
        
        setHoveredBin(null);
      });

    // Y Axis: Price Labels on ticks
    const yAxis = d3.axisLeft(yScale)
      .tickFormat((d) => {
        const bin = profileData.bins[parseInt(d)];
        return bin ? ((bin.priceMin + bin.priceMax) / 2).toFixed(decimals) : '';
      });

    gProfile.append('g')
      .attr('class', 'y-axis')
      .call(yAxis)
      .selectAll('text')
      .attr('fill', '#94a3b8')
      .attr('font-size', '7.5px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'bold');

    gProfile.selectAll('.y-axis path, .y-axis line')
      .attr('stroke', '#ffffff08');

    // Horizontal spot price dashed alert line overlay
    const pricesList = filteredTicks.map(t => t.price);
    const minPrice = Math.min(...pricesList);
    const maxPrice = Math.max(...pricesList);
    const priceRange = maxPrice - minPrice;
    
    if (priceRange > 0 && currentPrice >= minPrice && currentPrice <= maxPrice) {
      const fraction = (currentPrice - minPrice) / priceRange;
      const priceY = profileHeight - (fraction * profileHeight);

      if (priceY >= 0 && priceY <= profileHeight) {
        gProfile.append('line')
          .attr('x1', 0)
          .attr('y1', priceY)
          .attr('x2', chartWidth)
          .attr('y2', priceY)
          .attr('stroke', '#00e5a0')
          .attr('stroke-width', 1)
          .attr('stroke-dasharray', '3,2')
          .style('opacity', 0.8);

        gProfile.append('text')
          .attr('x', chartWidth - 2)
          .attr('y', priceY - 3)
          .attr('text-anchor', 'end')
          .attr('fill', '#00e5a0')
          .attr('font-size', '7px')
          .attr('font-family', 'monospace')
          .attr('font-weight', 'black')
          .text(`LIVE SPOT: ${currentPrice.toFixed(decimals)}`);
      }
    }

    // ==========================================
    // 2. RENDERING PRICE TIMELINE + BRUSH (BOTTOM)
    // ==========================================
    
    const times = ticks.map(t => t.time);
    const minTime = d3.min(times) || new Date();
    const maxTime = d3.max(times) || new Date();
    
    // Timeline Scales
    const xScaleTimeline = d3.scaleTime()
      .domain([minTime, maxTime])
      .range([0, chartWidth]);

    const allPrices = ticks.map(t => t.price);
    const absMinPrice = d3.min(allPrices) || 0;
    const absMaxPrice = d3.max(allPrices) || 100;
    const timelinePricePadding = (absMaxPrice - absMinPrice) * 0.05 || 0.1;

    const yScaleTimeline = d3.scaleLinear()
      .domain([absMinPrice - timelinePricePadding, absMaxPrice + timelinePricePadding])
      .range([timelineHeight, 0]);

    // Timeline Area path
    const area = d3.area<TickData>()
      .x(d => xScaleTimeline(d.time))
      .y0(timelineHeight)
      .y1(d => yScaleTimeline(d.price))
      .curve(d3.curveMonotoneX);

    gTimeline.append('path')
      .datum(ticks)
      .attr('fill', 'url(#timeline-area-grad)')
      .attr('d', area);

    // Timeline Sparkline Path
    const line = d3.line<TickData>()
      .x(d => xScaleTimeline(d.time))
      .y(d => yScaleTimeline(d.price))
      .curve(d3.curveMonotoneX);

    gTimeline.append('path')
      .datum(ticks)
      .attr('fill', 'none')
      .attr('stroke', '#6366f1')
      .attr('stroke-width', 1.2)
      .attr('d', line);

    // Timeline Bottom Time Axis
    const xAxisTimeline = d3.axisBottom(xScaleTimeline)
      .ticks(4)
      .tickFormat(d3.timeFormat('%H:%M') as any);

    gTimeline.append('g')
      .attr('class', 'x-axis-timeline')
      .attr('transform', `translate(0, ${timelineHeight})`)
      .call(xAxisTimeline)
      .selectAll('text')
      .attr('fill', '#475569')
      .attr('font-size', '6.5px')
      .attr('font-family', 'monospace');

    gTimeline.selectAll('.x-axis-timeline path, .x-axis-timeline line')
      .attr('stroke', '#ffffff05');

    // Dynamic brushed window title label
    svg.append('text')
      .attr('x', margin.left)
      .attr('y', margin.top + profileHeight + 22)
      .attr('fill', '#64748b')
      .attr('font-size', '7.5px')
      .attr('font-family', 'monospace')
      .attr('font-weight', 'black')
      .text('◀ DRAG TIMELINE BRUSH TO FILTER SESSION DETAILS ▶');

    // Create D3 Brush mechanism
    const brush = d3.brushX()
      .extent([[0, 0], [chartWidth, timelineHeight]])
      .on('brush end', (event) => {
        if (!event.sourceEvent) return; // Prevent infinite feedback loops
        const selection = event.selection;
        if (selection) {
          const [x0, x1] = selection;
          const start = xScaleTimeline.invert(x0);
          const end = xScaleTimeline.invert(x1);
          setBrushedRange([start, end]);
        } else {
          setBrushedRange(null);
        }
      });

    const brushG = gTimeline.append('g')
      .attr('class', 'brush');

    brushG.call(brush);

    // Handle styling of selection and drag ears nicely
    brushG.selectAll('.selection')
      .attr('fill', '#6366f1')
      .attr('fill-opacity', 0.12)
      .attr('stroke', '#818cf8')
      .attr('stroke-width', 1)
      .attr('rx', 2);

    brushG.selectAll('.handle')
      .attr('fill', '#818cf8')
      .attr('width', 4);

    // Restore brush visually if active on state re-render
    if (brushedRange) {
      const x0 = xScaleTimeline(brushedRange[0]);
      const x1 = xScaleTimeline(brushedRange[1]);
      if (!isNaN(x0) && !isNaN(x1)) {
        brushG.call(brush.move, [x0, x1]);
      }
    } else {
      brushG.call(brush.move, null);
    }

  }, [profileData, ticks, brushedRange, currentPrice, decimals]);

  // Helper formatting for timestamps
  const formatTime = (d: Date) => {
    return d3.timeFormat('%H:%M:%S')(d);
  };

  return (
    <div id="d3-volume-profile-panel" className="bg-[#0c1020]/45 border border-white/[0.03] p-4 rounded-xl flex flex-col space-y-2 text-left relative overflow-hidden">
      
      {/* Title & Stats Summary Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-2.5 border-b border-white/[0.04] gap-2">
        <div className="flex items-center gap-2">
          <Activity size={13} className="text-indigo-400 animate-pulse" />
          <span className="font-mono text-[10.5px] font-black text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
            D3 Profile Order Flow
            <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/15 uppercase font-black font-sans">
              LIVE FLOW
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[8.5px] font-mono text-slate-500 uppercase">
          <span className="flex items-center gap-1 text-[#eab308] bg-[#eab308]/5 px-2 py-0.5 rounded border border-[#eab308]/15 font-bold">
            <Award size={10} />
            POC: ${profileData.pocPrice.toFixed(decimals)}
          </span>
          <span className="bg-slate-900/50 px-2 py-0.5 rounded text-slate-400 border border-white/5">
            12 BINS
          </span>
        </div>
      </div>

      {/* Main interactive segment splits */}
      <div className="flex flex-col lg:flex-row items-stretch gap-4">
        
        {/* Left Side: SVG rendering container */}
        <div ref={containerRef} className="flex-1 min-h-[240px] relative bg-slate-950/20 rounded-xl p-1 border border-white/[0.01]">
          <svg ref={svgRef} className="overflow-visible w-full h-full" />
        </div>

        {/* Right Side: Smart Interactive Metrics Terminal */}
        <div className="w-full lg:w-48 bg-slate-950/45 p-3.5 rounded-xl border border-white/[0.02] flex flex-col justify-between font-mono text-xs space-y-3 shrink-0">
          
          {/* 1. Active Tooltip state representation */}
          {hoveredBin ? (
            <div className="space-y-2.5 animate-fadeIn">
              <div className="flex items-center gap-1 border-b border-white/[0.04] pb-1.5">
                <BarChart3 size={11} className="text-indigo-400" />
                <span className="text-[8px] text-slate-400 uppercase tracking-widest font-black">BIN AUDIT DATA</span>
              </div>
              
              <div className="space-y-1">
                <span className="text-[7.5px] text-slate-500 block uppercase font-bold">Price Range:</span>
                <div className="text-white text-[10px] font-extrabold leading-none truncate">
                  ${hoveredBin.priceMin.toFixed(decimals)} - ${hoveredBin.priceMax.toFixed(decimals)}
                </div>
              </div>

              <div className="space-y-1.5 bg-slate-950/50 p-2 rounded border border-white/5">
                <div className="flex justify-between items-center text-[9.5px]">
                  <span className="text-slate-400">Total Activity:</span>
                  <span className="text-white font-black">{hoveredBin.volume} Ticks</span>
                </div>

                {/* Stacked Percentage bar inside tooltip */}
                {hoveredBin.volume > 0 && (
                  <div className="space-y-1">
                    <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-800 flex">
                      <div 
                        className="bg-emerald-500 h-full" 
                        style={{ width: `${(hoveredBin.bullishVolume / hoveredBin.volume) * 100}%` }}
                      />
                      <div 
                        className="bg-rose-500 h-full" 
                        style={{ width: `${(hoveredBin.bearishVolume / hoveredBin.volume) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[7px] text-slate-500 font-bold uppercase">
                      <span className="text-emerald-400">BUY {Math.round((hoveredBin.bullishVolume / hoveredBin.volume) * 100)}%</span>
                      <span className="text-rose-400">SELL {Math.round((hoveredBin.bearishVolume / hoveredBin.volume) * 100)}%</span>
                    </div>
                  </div>
                )}
              </div>

              {hoveredBin.isPoc && (
                <span className="text-[8px] font-black bg-[#eab308]/15 border border-[#eab308]/30 text-[#eab308] px-1.5 py-0.5 rounded block text-center uppercase tracking-widest animate-pulse">
                  🔥 Point of Control
                </span>
              )}
            </div>
          ) : (
            // 2. Macro Statistics of the Brushed Frame range
            <div className="space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-1 border-b border-white/[0.04] pb-1.5">
                  <Clock size={11} className="text-indigo-400 animate-pulse" />
                  <span className="text-[8px] text-slate-400 uppercase tracking-widest font-black">
                    {brushedRange ? 'BRUSHED PERIOD' : 'FULL MARKET SESSION'}
                  </span>
                </div>

                <div className="space-y-1">
                  <span className="text-[7.5px] text-slate-500 block uppercase font-bold">Time Window:</span>
                  <div className="text-slate-200 text-[10px] font-extrabold flex items-center gap-1">
                    <Calendar size={10} className="text-slate-500 shrink-0" />
                    {sessionStats ? (
                      <span>{formatTime(sessionStats.startTime)} - {formatTime(sessionStats.endTime)}</span>
                    ) : (
                      <span>Scanning...</span>
                    )}
                  </div>
                </div>

                {sessionStats && (
                  <div className="space-y-2 pt-1">
                    <div className="space-y-1 bg-slate-900/40 p-2 rounded border border-white/[0.03]">
                      <span className="text-[7.5px] text-slate-500 block uppercase font-bold">SESSION DOMINANCE:</span>
                      <div className="text-[9.5px] font-black tracking-wide flex items-center gap-1 uppercase">
                        {sessionStats.sentiment === 'BULLISH_ACCUMULATION' ? (
                          <>
                            <TrendingUp size={11} className="text-emerald-400" />
                            <span className="text-emerald-400">Bullish Accumulation</span>
                          </>
                        ) : sessionStats.sentiment === 'BEARISH_DISTRIBUTION' ? (
                          <>
                            <TrendingDown size={11} className="text-rose-400" />
                            <span className="text-rose-400">Bearish Distribution</span>
                          </>
                        ) : (
                          <span className="text-slate-400">Equilibrium</span>
                        )}
                      </div>
                    </div>

                    {/* Macro Buy/Sell Progress Split */}
                    <div className="space-y-1">
                      <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-800 flex">
                        <div 
                          className="bg-emerald-500 h-full" 
                          style={{ width: `${sessionStats.bullPct}%` }}
                        />
                        <div 
                          className="bg-rose-500 h-full" 
                          style={{ width: `${sessionStats.bearPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[7.5px] font-black uppercase">
                        <span className="text-emerald-400">BUY: {sessionStats.bullPct}%</span>
                        <span className="text-rose-400">SELL: {sessionStats.bearPct}%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {brushedRange ? (
                <button 
                  onClick={() => setBrushedRange(null)}
                  className="w-full py-1.5 text-[8.5px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300 rounded font-black uppercase tracking-wider transition-all cursor-pointer text-center"
                >
                  RESET FILTERS
                </button>
              ) : (
                <div className="text-[7px] text-slate-500 text-center leading-normal uppercase">
                  Click and drag across the timeline graph below to filter and isolate order flows.
                </div>
              )}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
