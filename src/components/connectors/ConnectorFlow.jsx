import React, { useState } from 'react';
import { StandardCard } from "@/components/templates/CardTemplate";
import { EmptyState } from "@/components/templates/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Play, Settings, Zap } from "lucide-react";

export default function ConnectorFlow({ flows, onCreateFlow, onEditFlow, onRunFlow }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold">Automation Flows</h3>
        <Button onClick={onCreateFlow} className="gap-2">
          <Zap className="w-4 h-4" />
          Create Flow
        </Button>
      </div>

      {flows.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No Automation Flows Yet"
          description="Create automated workflows to connect your family apps and save time."
          action={
            <Button onClick={onCreateFlow} className="gap-2">
              <Zap className="w-4 h-4" />
              Create Your First Flow
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {flows.map((flow, index) => (
            <StandardCard 
              key={index} 
              title={flow.name}
              hover
              headerActions={
                <>
                  <Badge variant={flow.active ? "default" : "secondary"}>
                    {flow.active ? "Active" : "Inactive"}
                  </Badge>
                  <Button variant="ghost" size="sm" onClick={() => onEditFlow(flow)}>
                    <Settings className="w-4 h-4" />
                  </Button>
                </>
              }
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <flow.trigger.icon className="w-5 h-5" style={{ color: flow.trigger.color }} />
                  <span className="text-sm font-medium">{flow.trigger.name}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-400" />
                <div className="flex items-center gap-2">
                  <flow.action.icon className="w-5 h-5" style={{ color: flow.action.color }} />
                  <span className="text-sm font-medium">{flow.action.name}</span>
                </div>
              </div>
              
              <p className="text-sm text-gray-600 mb-4">{flow.description}</p>
              
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">
                  Last run: {flow.lastRun || 'Never'}
                </span>
                <Button size="sm" onClick={() => onRunFlow(flow)} className="gap-1">
                  <Play className="w-3 h-3" />
                  Test Run
                </Button>
              </div>
            </StandardCard>
          ))}
        </div>
      )}
    </div>
  );
}