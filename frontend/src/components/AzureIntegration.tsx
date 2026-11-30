import { motion } from 'motion/react';
import { Shield, CheckCircle2, Lock, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import React from 'react';

export function AzureIntegration() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-sm overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#F1F5F9] transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#2563EB]/20 border border-[#2563EB]/30 rounded-sm">
            <Shield className="w-4 h-4 text-[#2563EB]" strokeWidth={1.5} />
          </div>
          <span className="text-sm font-medium text-[#334155] tracking-wide">
            Powered by Microsoft Azure
          </span>
        </div>
        
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-[#94A3B8]" strokeWidth={1.5} />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#94A3B8]" strokeWidth={1.5} />
        )}
      </button>

      {/* Status indicators - Always visible */}
      <div className="px-4 pb-3 space-y-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" strokeWidth={2} />
          <span className="text-xs text-[#64748B]">All systems secure</span>
        </div>
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-[#16A36A]" strokeWidth={2} />
          <span className="text-xs text-[#64748B]">Compliance validated</span>
        </div>
      </div>

      {/* Expanded details */}
      <motion.div
        initial={false}
        animate={{
          height: isExpanded ? 'auto' : 0,
          opacity: isExpanded ? 1 : 0,
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <div className="px-4 pb-4 pt-2 border-t border-[#EEF1F6] space-y-3">
          {/* Services */}
          <div>
            <div className="text-[10px] font-medium text-[#94A3B8] uppercase tracking-wider mb-2">
              Active Services
            </div>
            <div className="space-y-1.5">
              {[
                'Azure OpenAI Service',
                'Azure Cognitive Search',
                'Azure Monitor',
                'Azure Key Vault',
              ].map((service, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-[#2563EB]" />
                  <span className="text-xs text-[#64748B]">{service}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Compliance */}
          <div>
            <div className="text-[10px] font-medium text-[#94A3B8] uppercase tracking-wider mb-2">
              Compliance
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['SOC 2', 'ISO 27001', 'GDPR', 'HIPAA'].map((cert, i) => (
                <span
                  key={i}
                  className="text-[10px] px-2 py-0.5 bg-[#16A36A]/10 text-[#16A36A] border border-[#16A36A]/30 rounded-sm font-mono"
                >
                  {cert}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
