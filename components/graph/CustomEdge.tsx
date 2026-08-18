"use client";

import { memo } from "react";
import { getBezierPath, EdgeLabelRenderer, type EdgeProps } from "reactflow";

export interface CuriosityEdgeData {
  label?: string;
  dimmed: boolean;
  highlighted: boolean;
  showLabel: boolean;
}

function CuriosityEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps<CuriosityEdgeData>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.35,
  });

  const dimmed = data?.dimmed;
  const highlighted = data?.highlighted;

  return (
    <>
      <path
        id={id}
        d={edgePath}
        fill="none"
        markerEnd={markerEnd}
        style={{
          stroke: highlighted ? "#d9a466" : "#333d4d",
          strokeWidth: highlighted ? 1.75 : 1.25,
          opacity: dimmed ? 0.08 : highlighted ? 0.9 : 0.45,
        }}
      />
      {data?.showLabel && data.label && !dimmed && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              opacity: highlighted ? 1 : 0.55,
            }}
            className="pointer-events-none select-none rounded-full border border-void-600 bg-void-900/90 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wide text-mist-300"
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const CuriosityEdge = memo(CuriosityEdgeComponent);
