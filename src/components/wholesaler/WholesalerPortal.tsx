"use client";

import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NavigationHeader } from "@/components/layout/NavigationHeader";
import WholesalerDashboard from "@/components/wholesaler/WholesalerDashboard";
import OrderManagement from "@/components/wholesaler/OrderManagement";
import AccountSettings from "@/components/wholesaler/AccountSettings";
import { Building2, ClipboardList, UserCog } from "lucide-react";

export default function WholesalerPortal() {
  return (
    <div className="min-h-screen bg-gray-50">
      <NavigationHeader
        title="Wholesaler Portal"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Wholesaler Portal" },
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs defaultValue="catalog" className="space-y-6">
          <TabsList>
            <TabsTrigger value="catalog" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Catalog
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center gap-2">
              <UserCog className="h-4 w-4" />
              Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="catalog" className="space-y-4">
            <WholesalerDashboard />
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <OrderManagement />
          </TabsContent>

          <TabsContent value="account" className="space-y-4">
            <AccountSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}