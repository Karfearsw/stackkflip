"use client";

import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { CreditCard, User, Settings } from "lucide-react";

export default function AccountSettings() {
  const { user } = useAuth();
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [defaultPricingView, setDefaultPricingView] = useState("asking");
  const [autoGenerateInvoices, setAutoGenerateInvoices] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const saveProfile = async () => {
    try {
      if (!user) {
        toast.error("You must be logged in");
        return;
      }
      // Stubbed API call for profile save
      await new Promise(res => setTimeout(res, 400));
      toast.success("Profile updated");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save profile");
    }
  };

  const savePreferences = async () => {
    try {
      await new Promise(res => setTimeout(res, 300));
      toast.success("Preferences saved");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save preferences");
    }
  };

  const savePaymentMethod = async () => {
    try {
      await new Promise(res => setTimeout(res, 500));
      toast.success("Payment method saved");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save payment method");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Company Name</Label>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Holdings" />
            </div>
            <div>
              <Label>Contact Name</Label>
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="John Doe" />
            </div>
            <div>
              <Label>Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@acme.com" />
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 555-5555" />
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Main St, City, ST" />
            </div>
          </div>
          <div className="text-right">
            <Button onClick={saveProfile}>Save Profile</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" /> Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <Label>Default Pricing View</Label>
              <select
                value={defaultPricingView}
                onChange={(e) => setDefaultPricingView(e.target.value)}
                className="mt-1 block w-full border rounded-md px-3 py-2"
              >
                <option value="asking">Asking Price</option>
                <option value="price_per_sqft">Price per Sq Ft</option>
                <option value="estimated_rent">Estimated Rent</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={autoGenerateInvoices} onCheckedChange={setAutoGenerateInvoices} />
              <span>Auto-generate invoices on order submit</span>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={notificationsEnabled} onCheckedChange={setNotificationsEnabled} />
              <span>Enable notifications</span>
            </div>
          </div>
          <div className="text-right">
            <Button onClick={savePreferences}>Save Preferences</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> Payment Method</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Card Number</Label>
              <Input placeholder="4242 4242 4242 4242" />
            </div>
            <div>
              <Label>Name on Card</Label>
              <Input placeholder="John Doe" />
            </div>
            <div>
              <Label>Expiry (MM/YY)</Label>
              <Input placeholder="12/28" />
            </div>
            <div>
              <Label>CVC</Label>
              <Input placeholder="123" />
            </div>
          </div>
          <div className="text-right">
            <Button onClick={savePaymentMethod}>Save Payment Method</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}