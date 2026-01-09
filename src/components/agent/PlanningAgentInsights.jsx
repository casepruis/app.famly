// src/components/agent/PlanningAgentInsights.jsx
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, AlertTriangle, Lightbulb, CheckCircle, X, Calendar, Users, MapPin, Plus } from 'lucide-react';
import { useFamilyData } from '../../hooks/FamilyDataContext';
import { Task, ScheduleEvent } from '../../api/entities';

const PlanningAgentInsights = ({ familyId, analysisType = 'full', analysisWindowWeeks = 8, daysAhead = 56 }) => {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  
  const { familyData, events, tasks } = useFamilyData();

  const analyzeSchedule = async (type = 'full') => {
    if (!familyId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const endpoint = type === 'problems' ? 
        `/agent/analyze/${familyId}/quick?days_ahead=${daysAhead}&analysis_type=${type}` :
        `/agent/analyze/${familyId}`;
      
      const requestBody = type !== 'problems' ? {
        family_id: familyId,
        analysis_type: type,
        analysis_window_weeks: analysisWindowWeeks,
        date_range_start: new Date().toISOString(),
        date_range_end: new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString()
      } : null;
      
      const API_BASE = (import.meta?.env?.VITE_API_BASE) || "/api";
      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: type === 'problems' ? 'GET' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody ? JSON.stringify(requestBody) : null,
      });
      
      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }
      
      const result = await response.json();
      setAnalysisResult(result);
      setInsights(result.insights || []);
    } catch (err) {
      console.error('Agent analysis error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const dismissInsight = async (insightId) => {
    try {
      const API_BASE = (import.meta?.env?.VITE_API_BASE) || "/api";
      await fetch(`${API_BASE}/agent/insights/${insightId}/dismiss`, {
        method: 'PATCH',
      });
      
      // Remove from local state
      setInsights(prev => prev.filter(insight => insight.id !== insightId));
    } catch (err) {
      console.error('Failed to dismiss insight:', err);
    }
  };

  const resolveInsight = async (insightId, feedback = null) => {
    try {
      const API_BASE = (import.meta?.env?.VITE_API_BASE) || "/api";
      const response = await fetch(`${API_BASE}/agent/insights/${insightId}/resolve`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback }),
      });
      
      if (response.ok) {
        // Remove from local state
        setInsights(prev => prev.filter(insight => insight.id !== insightId));
      }
    } catch (err) {
      console.error('Failed to resolve insight:', err);
    }
  };

  const executeAction = async (action, insight) => {
    try {
      if (action.category === 'childcare') {
        // Create a task for finding childcare
        await Task.create({
          family_id: familyId,
          title: action.title,
          description: action.description,
          due_date: action.deadline,
          status: 'pending',
          priority: action.priority,
          category: 'childcare',
          created_by: familyData?.user?.id || 'agent',
          assigned_to: [], // Can be assigned later
        });
        
        // Show success message
        alert('Task created successfully! Check your Tasks page.');
        
      } else if (action.category === 'family_time') {
        // Create a calendar event for family activities
        const eventDate = insight.metadata?.start_date ? new Date(insight.metadata.start_date) : new Date();
        const startTime = new Date(eventDate);
        startTime.setHours(10, 0, 0, 0); // Default to 10 AM
        const endTime = new Date(startTime);
        endTime.setHours(endTime.getHours() + 2); // 2 hour duration
        
        await ScheduleEvent.create({
          family_id: familyId,
          title: action.title,
          description: action.description,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          category: 'family',
          family_member_ids: [], // Can be assigned to family members
          location: null,
        });
        
        // Show success message
        alert('Family event created successfully! Check your Schedule.');
        
      } else if (action.category === 'scheduling') {
        // Create a task for resolving scheduling conflicts
        await Task.create({
          family_id: familyId,
          title: action.title,
          description: action.description,
          due_date: action.deadline,
          status: 'pending',
          priority: action.priority,
          category: 'planning',
          created_by: familyData?.user?.id || 'agent',
          assigned_to: [],
        });
        
        // Show success message
        alert('Planning task created successfully! Check your Tasks page.');
      }
      
      // Mark the insight as resolved after action is taken
      await resolveInsight(insight.id, `Action taken: ${action.title}`);
      
    } catch (err) {
      console.error('Failed to execute action:', err);
      alert('Failed to create task/event. Please try again.');
    }
  };

  // Refresh insights when events or tasks change
  useEffect(() => {
    if (familyId) {
      analyzeSchedule(analysisType);
    }
  }, [familyId, analysisType, daysAhead, events?.length, tasks?.length]);

  const getInsightIcon = (type, severity) => {
    if (type === 'problem' || type === 'warning') {
      return <AlertTriangle className={`w-5 h-5 ${severity === 'critical' ? 'text-red-500' : severity === 'high' ? 'text-orange-500' : 'text-yellow-500'}`} />;
    }
    if (type === 'opportunity') {
      return <Lightbulb className="w-5 h-5 text-blue-500" />;
    }
    return <CheckCircle className="w-5 h-5 text-green-500" />;
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'bg-red-50 border-red-200';
      case 'high': return 'bg-orange-50 border-orange-200';
      case 'medium': return 'bg-yellow-50 border-yellow-200';
      case 'low': return 'bg-blue-50 border-blue-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const getActionIcon = (category) => {
    switch (category) {
      case 'childcare': return <Users className="w-4 h-4" />;
      case 'scheduling': return <Calendar className="w-4 h-4" />;
      case 'opportunities': return <Lightbulb className="w-4 h-4" />;
      case 'family_time': return <Users className="w-4 h-4" />;
      default: return <CheckCircle className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Analyzing your family schedule...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <span className="text-red-700">Analysis Error: {error}</span>
        </div>
        <button 
          onClick={() => analyzeSchedule(analysisType)}
          className="mt-2 px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Insights List */}
      <AnimatePresence>
        {insights.length === 0 && !loading ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 text-gray-500 text-sm"
          >
            <p>No insights available right now.</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {insights.map((insight, index) => (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow"
              >
                {/* Insight Header */}
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{insight.title}</h4>
                  <button
                    onClick={() => dismissInsight(insight.id)}
                    className="text-gray-400 hover:text-gray-600"
                    title="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Insight Description */}
                <p className="text-sm text-gray-600 mb-3">{insight.description}</p>

                {/* Action Items */}
                {insight.actions && insight.actions.length > 0 && (
                  <div className="space-y-2 mt-3 pt-3 border-t border-gray-100">
                    {insight.actions.map((action) => (
                      <div
                        key={action.id}
                        className="flex items-start justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">{action.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{action.description}</p>
                        </div>
                        <button
                          onClick={() => executeAction(action, insight)}
                          className="flex-shrink-0 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                          title={`Create ${action.category === 'family_time' ? 'event' : 'task'}`}
                        >
                          {action.category === 'family_time' ? 'Add Event' : 'Add Task'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PlanningAgentInsights;