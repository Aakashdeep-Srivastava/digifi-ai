import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Ship, AlertTriangle, CheckCircle, Info, ChevronLeft, ChevronRight, Map } from 'lucide-react';

interface LegendItem {
  icon?: React.ReactNode;
  color: string;
  label: string;
  description?: string;
  status?: 'critical' | 'warning' | 'safe' | 'info';
}

const legendItems: LegendItem[] = [
  {
    color: '#DC4545',
    label: 'Active Risk Route',
    description: 'Primary shipping route through crisis zone',
    status: 'critical',
    icon: <AlertTriangle className="w-3 h-3" strokeWidth={2} />,
  },
  {
    color: '#E99A20',
    label: 'Alternative Route',
    description: 'Backup route with moderate risk',
    status: 'warning',
  },
  {
    color: '#16A36A',
    label: 'Safe Route',
    description: 'Recommended diversion path',
    status: 'safe',
    icon: <CheckCircle className="w-3 h-3" strokeWidth={2} />,
  },
  {
    color: '#2563EB',
    label: 'Origin Port',
    description: 'Departure point',
    status: 'info',
  },
  {
    color: '#DC4545',
    label: 'Destination Port',
    description: 'Target arrival point',
    status: 'info',
  },
];

export function RouteLegend() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <motion.div
      className="absolute bottom-6 left-6 bg-[#F8FAFC]/98 border border-[#E2E8F0] rounded-sm flex flex-col z-20"
      initial={{ opacity: 0, x: -20 }}
      animate={{ 
        opacity: 1, 
        x: 0,
        width: isCollapsed ? 24 : 320
      }}
      transition={{ duration: 0.3 }}
      style={{ backdropFilter: 'blur(8px)' }}
    >
      {/* Toggle Button - always positioned inside or properly aligned */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-5 top-2 w-5 h-8 bg-[#F8FAFC] border border-l-0 border-[#E2E8F0] rounded-r-sm flex items-center justify-center text-[#94A3B8] hover:text-[#172033] hover:bg-[#E2E8F0] transition-colors z-30"
      >
        {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
      </button>

      {/* Content Container */}
      <div className={`transition-opacity duration-200 overflow-hidden ${isCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        {!isCollapsed && (
          <div className="p-4">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#E2E8F0]">
              <Ship className="w-4 h-4 text-[#2563EB]" strokeWidth={2} />
              <h3 className="text-xs font-semibold text-[#334155] uppercase tracking-wider">
                Aviation Routes Legend
              </h3>
            </div>

            {/* Legend Items */}
            <div className="space-y-3">
              {legendItems.map((item, index) => (
                <motion.div
                  key={item.label}
                  className="flex items-start gap-3"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.4 + index * 0.05 }}
                >
                  {/* Color indicator or icon */}
                  <div className="flex-shrink-0 mt-0.5">
                    {item.icon ? (
                      <div
                        className={`p-1 rounded-sm ${
                          item.status === 'critical'
                            ? 'bg-[#DC4545]/20 text-[#DC4545]'
                            : item.status === 'warning'
                            ? 'bg-[#E99A20]/20 text-[#E99A20]'
                            : item.status === 'safe'
                            ? 'bg-[#16A36A]/20 text-[#16A36A]'
                            : 'bg-[#2563EB]/20 text-[#2563EB]'
                        }`}
                      >
                        {item.icon}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div
                          className="w-8 h-0.5 rounded-full"
                          style={{
                            backgroundColor: item.color,
                            boxShadow: `0 0 8px ${item.color}40`,
                          }}
                        />
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: item.color,
                            boxShadow: `0 0 6px ${item.color}`,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Label and description */}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[#334155] mb-0.5">
                      {item.label}
                    </div>
                    {item.description && (
                      <div className="text-[10px] text-[#94A3B8] leading-tight">
                        {item.description}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Footer note */}
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-start gap-2">
              <Info className="w-3 h-3 text-[#94A3B8] flex-shrink-0 mt-0.5" strokeWidth={2} />
              <p className="text-[10px] text-[#94A3B8] leading-tight">
                Real-time route analysis powered by advanced AI and geopolitical risk data
              </p>
            </div>
            
            {/* Pulse indicator */}
            <div className="absolute top-4 right-4">
              <motion.div
                className="w-2 h-2 rounded-full bg-[#2563EB]"
                animate={{
                  opacity: [1, 0.3, 1],
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Collapsed State Indicator (Vertical Text) */}
      {isCollapsed && (
        <div className="h-full flex flex-col items-center py-4 gap-4">
          <Ship className="w-4 h-4 text-[#64748B]" strokeWidth={2} />
          <div className="[writing-mode:vertical-rl] rotate-180 text-xs font-medium text-[#64748B] tracking-wider whitespace-nowrap">
            LEGEND
          </div>
        </div>
      )}
    </motion.div>
  );
}