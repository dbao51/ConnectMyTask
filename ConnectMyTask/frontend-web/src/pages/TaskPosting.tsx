import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from 'react-query';
import { api } from '../services/api';
import toast from 'react-hot-toast';

interface TaskFormData {
  title: string;
  description: string;
  category: string;
  location: string;
  budget?: number;
  deadline?: string;
  latitude?: number;
  longitude?: number;
}

export const TaskPosting: React.FC = () => {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<TaskFormData>();
  const [aiPrice, setAiPrice] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const postTaskMutation = useMutation(
    (taskData: TaskFormData) => api.post('/tasks', taskData),
    {
      onSuccess: () => {
        toast.success('Task posted successfully!');
        reset();
        setAiPrice(null);
        queryClient.invalidateQueries('tasks');
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to post task');
      }
    }
  );

  const getAiPriceMutation = useMutation(
    (taskData: Partial<TaskFormData>) => api.post('/ai/predict-price', taskData),
    {
      onSuccess: (response) => {
        setAiPrice(response.data.aiSuggestedPrice);
        toast.success('AI price suggestion generated!');
      }
    }
  );

  const onSubmit = async (data: TaskFormData) => {
    const taskData = {
      ...data,
      aiSuggestedPrice: aiPrice || undefined,
      status: 'POSTED'
    };
    postTaskMutation.mutate(taskData);
  };

  const handleGetAiPrice = () => {
    const formData = new FormData(document.querySelector('form')!);
    const taskData = Object.fromEntries(formData);
    getAiPriceMutation.mutate(taskData);
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Post a New Task</h1>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-white p-6 rounded-lg shadow">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Task Title *
          </label>
          <input
            {...register('title', { required: 'Title is required' })}
            type="text"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="e.g., Fix air conditioner"
          />
          {errors.title && (
            <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description *
          </label>
          <textarea
            {...register('description', { 
              required: 'Description is required',
              minLength: { value: 20, message: 'Description must be at least 20 characters' }
            })}
            rows={4}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Describe your task in detail..."
          />
          {errors.description && (
            <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <select
              {...register('category', { required: 'Category is required' })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Select a category</option>
              <option value="DELIVERY">Delivery</option>
              <option value="HOME_REPAIR">Home Repair</option>
              <option value="CLEANING">Cleaning</option>
              <option value="IT_SUPPORT">IT Support</option>
              <option value="PERSONAL_ASSISTANT">Personal Assistant</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location *
            </label>
            <input
              {...register('location', { required: 'Location is required' })}
              type="text"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., District 1, Ho Chi Minh City"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Budget (USD)
            </label>
            <input
              {...register('budget', { min: 1 })}
              type="number"
              step="0.01"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., 50.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Deadline
            </label>
            <input
              {...register('deadline')}
              type="datetime-local"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* AI Price Suggestion */}
        {aiPrice && (
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-blue-800">AI Suggested Price</h3>
                <p className="text-2xl font-bold text-green-600">${aiPrice.toFixed(2)}</p>
                <p className="text-sm text-blue-600 mt-1">
                  Based on market rates, task complexity, and location
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAiPrice(null)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={handleGetAiPrice}
            disabled={getAiPriceMutation.isLoading}
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
          >
            {getAiPriceMutation.isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Getting AI Price...
              </>
            ) : (
              'Get AI Price Suggestion'
            )}
          </button>

          <button
            type="submit"
            disabled={postTaskMutation.isLoading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex-1"
          >
            {postTaskMutation.isLoading ? 'Posting...' : 'Post Task'}
          </button>
        </div>
      </form>
    </div>
  );
};