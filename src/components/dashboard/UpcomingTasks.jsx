import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { CheckSquare, ArrowRight, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import TaskForm from "@/components/tasks/TaskForm";
import { Task } from "@/api/entities";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "@/components/common/LanguageProvider";
import { format, parseISO } from "date-fns";
import { StandardCard, EmptyState } from "@/components/templates";

export default function UpcomingTasks({ tasks, familyMembers }) {
  const [showDialog, setShowDialog] = useState(false);
  const [dialogData, setDialogData] = useState(null);
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { toast } = useToast();
  const reload = (window.__famly_reload || (() => {}));
  
  const getAssigneeColor = (ids) => {
    if (!ids || ids.length === 0) return '#64748b';
    const member = familyMembers.find(m => ids.includes(m.id));
    return member?.color || '#6366f1';
  };

  const handleAddTask = () => {
    setDialogData(null);
    setShowDialog(true);
  };
  
  const handleDialogSave = async (taskData) => {
    try {
      const user = JSON.parse(localStorage.getItem("famlyai_user"));
      if (!user) throw new Error("User not loaded");
      let taskToSave = { ...taskData, family_id: user.family_id };
      await Task.create(taskToSave);
      toast({ title: t("task.createdTitle") || "Task created", description: taskToSave.title, duration: 5000 });
      setShowDialog(false);
      if (typeof reload === "function") reload();
    } catch (err) {
      toast({ title: t("errorSavingTask") || "Error saving task", description: err.message, variant: "destructive", duration: 5000 });
    }
  };

  return (
    <>
      {showDialog && (
        <TaskForm
          isOpen={showDialog}
          onClose={() => setShowDialog(false)}
          onSave={handleDialogSave}
          familyMembers={familyMembers}
          task={dialogData}
        />
      )}

      <StandardCard
        title={
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-gray-400" />
            <span className="text-sm font-medium text-gray-600">{t('upcomingTasks')}</span>
          </div>
        }
        action={
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 border-blue-200 text-blue-600 hover:bg-blue-50"
            onClick={handleAddTask}
          >
            <Plus className="h-4 w-4" />
          </Button>
        }
        className="h-full"
      >
        <div className="space-y-3">
          {tasks.length > 0 ? (
            tasks.map(task => (
              <div key={task.id} className="flex items-start gap-3">
                <div 
                  className="w-1 h-full rounded-full mt-1" 
                  style={{ backgroundColor: getAssigneeColor(task.assigned_to), alignSelf: 'stretch' }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-800 break-words">{task.title}</p>
                  <p className="text-xs text-gray-500">
                    {task.due_date ? `${t('due')} ${format(parseISO(task.due_date), 'P')}` : t('noDueDate')}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              icon={CheckSquare}
              title={t('noUpcomingTasks')}
              description={t('noUpcomingTasksDescription') || 'Create a task to get started'}
              action={handleAddTask}
              actionLabel={t('addTask') || 'Add Task'}
            />
          )}
        </div>
        
        {tasks.length > 0 && (
          <div className="flex gap-2 mt-4 pt-4 border-t">
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full text-blue-600 hover:text-blue-700" 
              onClick={() => navigate(createPageUrl('Tasks'))}
            >
              {t('viewAllTasks')} <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </StandardCard>
    </>
  );
}
