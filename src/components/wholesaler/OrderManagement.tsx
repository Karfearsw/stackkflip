"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Download, FileText, ListChecks, Search } from "lucide-react";

interface PropertyItem {
  id: string;
  address: string;
  city: string;
  state: string;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  square_feet?: number;
  property_type?: string;
  images?: string[];
  status?: string;
  created_at?: string;
}

interface OrderLine {
  propertyId: string;
  address: string;
  price: number;
  quantity: number; // kept for bulk semantics
}

export default function OrderManagement() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<string>("recent");
  const [lines, setLines] = useState<OrderLine[]>([]);

  const [buyerCompany, setBuyerCompany] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("Net 15");

  useEffect(() => {
    const fetchProperties = async () => {
      if (!user) return;
      try {
        setLoading(true);
        const params = new URLSearchParams({ wholesaler_id: user.id, status: "active", limit: "50" });
        const res = await fetch(`/api/wholesaler/properties?${params.toString()}`);
        if (!res.ok) throw new Error("Failed to load properties");
        const data = await res.json();
        setProperties((data.properties || []).map((p: any) => ({
          id: p.id,
          address: `${p.address}, ${p.city}, ${p.state}`,
          city: p.city,
          state: p.state,
          price: Number(p.price) || 0,
          bedrooms: p.bedrooms,
          bathrooms: p.bathrooms,
          square_feet: p.square_feet,
          property_type: p.property_type,
          images: p.images,
          status: p.status,
          created_at: p.created_at,
        })));
      } catch (err) {
        console.error(err);
        toast.error("Failed to load properties for orders");
      } finally {
        setLoading(false);
      }
    };
    fetchProperties();
  }, [user]);

  const filtered = useMemo(() => {
    let list = properties;
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(p => p.address.toLowerCase().includes(s) || p.city.toLowerCase().includes(s) || p.state.toLowerCase().includes(s));
    }
    switch (sortBy) {
      case "price-asc":
        return [...list].sort((a, b) => a.price - b.price);
      case "price-desc":
        return [...list].sort((a, b) => b.price - a.price);
      case "recent":
      default:
        return [...list].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    }
  }, [properties, search, sortBy]);

  const addLine = (p: PropertyItem) => {
    setLines(prev => {
      const existing = prev.find(l => l.propertyId === p.id);
      if (existing) {
        return prev.map(l => (l.propertyId === p.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { propertyId: p.id, address: p.address, price: p.price, quantity: 1 }];
    });
  };

  const removeLine = (propertyId: string) => setLines(prev => prev.filter(l => l.propertyId !== propertyId));
  const updateQty = (propertyId: string, qty: number) => setLines(prev => prev.map(l => (l.propertyId === propertyId ? { ...l, quantity: Math.max(1, qty) } : l)));

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  const submitOrder = async () => {
    if (!user) {
      toast.error("You must be logged in to submit orders");
      return;
    }
    if (!buyerCompany || !buyerEmail || lines.length === 0) {
      toast.error("Please complete order details and add at least one item");
      return;
    }

    try {
      setLoading(true);
      // Stubbed submit; integrate with backend/ERP later
      await new Promise(res => setTimeout(res, 600));
      toast.success("Order submitted successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit order");
    } finally {
      setLoading(false);
    }
  };

  const generateInvoice = () => {
    if (lines.length === 0) {
      toast.error("Add items to generate an invoice");
      return;
    }
    const win = window.open("", "_blank");
    if (!win) return;
    const date = new Date().toLocaleString();
    const rows = lines
      .map(
        l => `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${l.address}</td><td style="padding:8px;text-align:right;">$${l.price.toLocaleString()}</td><td style="padding:8px;text-align:center;">${l.quantity}</td><td style="padding:8px;text-align:right;">$${(l.price * l.quantity).toLocaleString()}</td></tr>`
      )
      .join("");
    const html = `
      <html>
        <head><title>Invoice ${poNumber || "N/A"}</title></head>
        <body style="font-family:Arial, sans-serif;padding:24px;">
          <h2>Invoice</h2>
          <div style="margin-bottom:8px;">Date: ${date}</div>
          <div style="margin-bottom:8px;">PO Number: ${poNumber || "N/A"}</div>
          <div style="margin-bottom:16px;">Buyer: ${buyerCompany} (${buyerEmail})</div>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #000;">Property</th>
                <th style="text-align:right;padding:8px;border-bottom:2px solid #000;">Price</th>
                <th style="text-align:center;padding:8px;border-bottom:2px solid #000;">Qty</th>
                <th style="text-align:right;padding:8px;border-bottom:2px solid #000;">Line Total</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="padding:8px;text-align:right;font-weight:bold;">Subtotal</td>
                <td style="padding:8px;text-align:right;font-weight:bold;">$${subtotal.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
          <div style="margin-top:16px;">Terms: ${terms}</div>
          ${notes ? `<div style="margin-top:8px;">Notes: ${notes}</div>` : ""}
        </body>
      </html>`;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5" /> Create Order
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input placeholder="Search properties" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger><SelectValue placeholder="Sort" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Most Recent</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-right">
              <Button variant="outline" onClick={generateInvoice} className="gap-2">
                <Download className="h-4 w-4" /> Generate Invoice
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="text-sm font-medium mb-2">Catalog</div>
              <div className="border rounded-md overflow-hidden">
                <div className="max-h-[360px] overflow-auto divide-y">
                  {loading ? (
                    <div className="p-4 text-sm text-gray-500">Loading...</div>
                  ) : filtered.length === 0 ? (
                    <div className="p-4 text-sm text-gray-500">No properties found</div>
                  ) : (
                    filtered.map((p) => (
                      <div key={p.id} className="p-3 flex items-center justify-between">
                        <div className="truncate">
                          <div className="font-medium truncate">{p.address}</div>
                          <div className="text-xs text-gray-500">${p.price.toLocaleString()} • {p.city}, {p.state}</div>
                        </div>
                        <Button size="sm" variant="secondary" onClick={() => addLine(p)}>Add</Button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div>
              <div className="text-sm font-medium mb-2">Order Items</div>
              <div className="border rounded-md overflow-hidden">
                <div className="max-h-[360px] overflow-auto divide-y">
                  {lines.length === 0 ? (
                    <div className="p-4 text-sm text-gray-500">No items added</div>
                  ) : (
                    lines.map((l) => (
                      <div key={l.propertyId} className="p-3 flex items-center justify-between gap-3">
                        <div className="truncate">
                          <div className="font-medium truncate">{l.address}</div>
                          <div className="text-xs text-gray-500">${l.price.toLocaleString()} each</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min={1}
                            value={l.quantity}
                            onChange={(e) => updateQty(l.propertyId, Number(e.target.value))}
                            className="w-20"
                          />
                          <Button size="sm" variant="destructive" onClick={() => removeLine(l.propertyId)}>Remove</Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 flex items-center justify-between">
                  <div className="text-sm text-gray-600">Subtotal</div>
                  <div className="font-semibold">${subtotal.toLocaleString()}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Buyer Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input placeholder="Buyer Company" value={buyerCompany} onChange={(e) => setBuyerCompany(e.target.value)} />
                <Input placeholder="Buyer Email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} />
                <Input placeholder="PO Number" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Terms & Notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select value={terms} onValueChange={setTerms}>
                  <SelectTrigger><SelectValue placeholder="Payment Terms" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Net 15">Net 15</SelectItem>
                    <SelectItem value="Net 30">Net 30</SelectItem>
                    <SelectItem value="Due on receipt">Due on receipt</SelectItem>
                  </SelectContent>
                </Select>
                <Input placeholder="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </CardContent>
            </Card>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" className="gap-2" onClick={generateInvoice}>
              <FileText className="h-4 w-4" /> Invoice Preview
            </Button>
            <Button onClick={submitOrder} disabled={loading}>
              {loading ? "Submitting..." : "Submit Order"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}