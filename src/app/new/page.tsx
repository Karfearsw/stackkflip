"use client";

import { MainLayout } from "@/components/layout/MainLayout";
import { LeadIntakeForm } from "@/components/forms/lead-intake-form";

export default function NewPage() {
  return (
    <MainLayout navigationTitle="Create New Entry" breadcrumbs={[
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'New Entry' }
    ]}>
      <div className="max-w-4xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-black">Create New Lead</h1>
          <p className="text-gray-600">
            Enter the property owner and property details to create a new lead.
          </p>
        </div>
        <LeadIntakeForm />
      </div>
    </MainLayout>
  );
}