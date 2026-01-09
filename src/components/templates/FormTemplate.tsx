/**
 * Form Template Components
 * 
 * Reusable form layouts with consistent spacing and structure.
 * Use these templates to ensure forms have proper spacing,
 * validation feedback, and accessible labels.
 */

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface FormFieldProps {
  label: string;
  id?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

interface FormSectionProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

interface FormActionsProps {
  onCancel?: () => void;
  onSubmit: (e?: React.FormEvent) => void;
  submitLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  isValid?: boolean;
}

interface StandardFormProps {
  title?: string;
  description?: string;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  children: React.ReactNode;
  submitLabel?: string;
  isLoading?: boolean;
  showCard?: boolean;
}

interface InlineFormFieldProps {
  label: string;
  description?: string;
  children: React.ReactNode;
}

interface FormGridProps {
  columns?: number;
  children: React.ReactNode;
}

/**
 * FormField
 * 
 * A consistent form field with label, input, and error message.
 */
export function FormField({ 
  label, 
  id, 
  error, 
  hint, 
  required = false,
  children 
}: FormFieldProps) {
  const fieldId = id || label.toLowerCase().replace(/\s+/g, '-');
  
  return (
    <div className="space-y-2">
      <Label htmlFor={fieldId} className="text-sm font-medium">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      
      {children}
      
      {hint && !error && (
        <p className="text-xs text-gray-600 dark:text-gray-400">
          {hint}
        </p>
      )}
      
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * FormSection
 * 
 * A section within a form with optional title and description.
 * 
 * @param {Object} props
 * @param {string} [props.title] - Section title
 * @param {string} [props.description] - Section description
 * @param {React.ReactNode} props.children - Form fields
 * 
 * @example
 * <FormSection title="Personal Information" description="Basic details about you">
 *   <FormField label="Name"><Input /></FormField>
 *   <FormField label="Email"><Input /></FormField>
 * </FormSection>
 */
export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <div className="space-y-4">
      {(title || description) && (
        <div className="mb-4">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {description}
            </p>
          )}
        </div>
      )}
      
      <div className="space-y-4">
        {children}
      </div>
    </div>
  );
}

/**
 * FormActions
 * 
 * Standard form action buttons (Submit/Cancel) with consistent spacing.
 * 
 * @param {Object} props
 * @param {Function} [props.onCancel] - Cancel button handler
 * @param {Function} props.onSubmit - Submit button handler
 * @param {string} [props.submitLabel="Save"] - Submit button label
 * @param {string} [props.cancelLabel="Cancel"] - Cancel button label
 * @param {boolean} [props.isLoading=false] - Whether form is submitting
 * @param {boolean} [props.isValid=true] - Whether form is valid
 * 
 * @example
 * <FormActions 
 *   onCancel={() => setOpen(false)}
 *   onSubmit={handleSubmit(onSubmit)}
 *   submitLabel={t('save')}
 *   isLoading={isSubmitting}
 * />
 */
export function FormActions({ 
  onCancel, 
  onSubmit,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  isLoading = false,
  isValid = true
}: FormActionsProps) {
  return (
    <div className="flex justify-end space-x-4 pt-6 border-t">
      {onCancel && (
        <Button 
          type="button"
          variant="outline" 
          onClick={onCancel}
          disabled={isLoading}
        >
          {cancelLabel}
        </Button>
      )}
      
      <Button 
        type="submit"
        onClick={onSubmit}
        disabled={isLoading || !isValid}
      >
        {isLoading ? "Saving..." : submitLabel}
      </Button>
    </div>
  );
}

/**
 * StandardForm
 * 
 * A complete form layout with consistent structure.
 * 
 * @param {Object} props
 * @param {string} [props.title] - Form title
 * @param {string} [props.description] - Form description
 * @param {Function} props.onSubmit - Form submit handler
 * @param {Function} [props.onCancel] - Cancel handler
 * @param {React.ReactNode} props.children - Form fields
 * @param {string} [props.submitLabel="Save"] - Submit button label
 * @param {boolean} [props.isLoading=false] - Whether form is submitting
 * @param {boolean} [props.showCard=true] - Wrap form in a card
 * 
 * @example
 * <StandardForm 
 *   title="Create Event"
 *   description="Schedule a new family event"
 *   onSubmit={handleSubmit}
 *   onCancel={() => setOpen(false)}
 * >
 *   <FormField label="Title"><Input /></FormField>
 *   <FormField label="Date"><Input type="date" /></FormField>
 * </StandardForm>
 */
export function StandardForm({ 
  title,
  description,
  onSubmit,
  onCancel,
  children,
  submitLabel = "Save",
  isLoading = false,
  showCard = true
}: StandardFormProps) {
  const formContent = (
    <form onSubmit={onSubmit} className="space-y-6">
      {(title || description) && (
        <div className="mb-6">
          {title && (
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              {description}
            </p>
          )}
        </div>
      )}
      
      {children}
      
      <FormActions 
        onSubmit={onSubmit}
        onCancel={onCancel}
        submitLabel={submitLabel}
        isLoading={isLoading}
      />
    </form>
  );
  
  if (showCard) {
    return (
      <Card className="p-card">
        {formContent}
      </Card>
    );
  }
  
  return formContent;
}

/**
 * InlineFormField
 * 
 * A horizontal form field with label and input side-by-side.
 * Good for compact forms or settings pages.
 * 
 * @param {Object} props
 * @param {string} props.label - Field label
 * @param {string} [props.description] - Field description
 * @param {React.ReactNode} props.children - Input component
 * 
 * @example
 * <InlineFormField label="Email Notifications" description="Receive daily summaries">
 *   <Switch />
 * </InlineFormField>
 */
export function InlineFormField({ label, description, children }: InlineFormFieldProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0">
      <div className="flex-1 mr-4">
        <Label className="text-sm font-medium">
          {label}
        </Label>
        {description && (
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            {description}
          </p>
        )}
      </div>
      <div>
        {children}
      </div>
    </div>
  );
}

/**
 * FormGrid
 * 
 * A responsive grid layout for form fields.
 * 
 * @param {Object} props
 * @param {number} [props.columns=2] - Number of columns on desktop
 * @param {React.ReactNode} props.children - Form fields
 * 
 * @example
 * <FormGrid columns={2}>
 *   <FormField label="First Name"><Input /></FormField>
 *   <FormField label="Last Name"><Input /></FormField>
 * </FormGrid>
 */
export function FormGrid({ columns = 2, children }: FormGridProps) {
  const gridClass = `grid grid-cols-1 md:grid-cols-${columns} gap-4`;
  
  return (
    <div className={gridClass}>
      {children}
    </div>
  );
}
