"use client";

import React from "react";
import { CanvasZoomControls } from "../toolbar/canvas-zoom-controls";

export const FloatingZoomDock: React.FC = () => {
  return (
    <div className="hidden md:flex fixed md:absolute bottom-4 left-1/2 -translate-x-1/2 z-20 print:hidden">
      <div className="rounded-2xl bg-card/95 backdrop-blur-md shadow-lg border border-border/70 p-1">
        <CanvasZoomControls className="border-none shadow-none bg-transparent h-8" />
      </div>
    </div>
  );
};
