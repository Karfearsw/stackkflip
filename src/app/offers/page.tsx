"use client";

import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OfferCard } from "@/components/offers/OfferCard";
import { OfferFilters } from "@/components/offers/OfferFilters";
import dynamic from "next/dynamic";
import { ModalSkeleton } from "@/components/ui/LoadingSkeletons";
import { trpc } from "@/lib/trpc-client";
import { OfferStatus } from "@prisma/client";

// Dynamic import for heavy modal component
const AddOfferModal = dynamic(() => import("@/components/offers/AddOfferModal").then(mod => ({ default: mod.AddOfferModal })), {
  loading: () => <ModalSkeleton />,
  ssr: false
});
import { Plus, Search, Filter, Grid, List, TrendingUp, Clock, CheckCircle, XCircle } from "lucide-react";

// Data now fetched from backend via tRPC

export default function OffersPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [showAddModal, setShowAddModal] = useState(false);
  const [filters, setFilters] = useState({
    status: "all",
    propertyId: "all",
    dateRange: "all"
  });

  const statusParam = filters.status === "all" ? undefined : (filters.status as OfferStatus);
  const propertyParam = filters.propertyId === "all" ? undefined : filters.propertyId;
  const { data, isLoading, refetch } = trpc.offers.getAll.useQuery({ status: statusParam, propertyId: propertyParam, page: 1, limit: 20 });
  const { data: stats } = trpc.offers.getStats.useQuery();

  // Loading state
  if (isLoading) {
    return (
      <MainLayout>
        <div className="p-6">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Client-side search and additional filters
  const offers = (data?.offers || []).filter((offer) => {
    const buyerName = offer.buyerName || "";
    const propertyAddress = offer.property?.address || "";
    const buyerEmail = offer.buyerEmail || "";
    const matchesSearch =
      buyerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      propertyAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
      buyerEmail.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesProperty =
      filters.propertyId === "all" || offer.propertyId === filters.propertyId;

    const matchesDateRange = (() => {
      if (filters.dateRange === "all") return true;
      const created = new Date(offer.createdAt as any);
      const now = new Date();
      const start = new Date(now);
      switch (filters.dateRange) {
        case "today":
          start.setHours(0, 0, 0, 0);
          break;
        case "week":
          start.setDate(now.getDate() - 7);
          break;
        case "month":
          start.setMonth(now.getMonth() - 1);
          break;
        case "quarter":
          start.setMonth(now.getMonth() - 3);
          break;
        case "year":
          start.setFullYear(now.getFullYear() - 1);
          break;
        default:
          return true;
      }
      return created >= start;
    })();

    return matchesSearch && matchesProperty && matchesDateRange;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING": return "bg-yellow-100 text-yellow-800";
      case "ACCEPTED": return "bg-green-100 text-green-800";
      case "REJECTED": return "bg-red-100 text-red-800";
      case "COUNTERED": return "bg-blue-100 text-blue-800";
      case "WITHDRAWN": return "bg-gray-200 text-gray-700";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "PENDING": return <Clock className="h-4 w-4" />;
      case "ACCEPTED": return <CheckCircle className="h-4 w-4" />;
      case "REJECTED": return <XCircle className="h-4 w-4" />;
      case "COUNTERED": return <TrendingUp className="h-4 w-4" />;
      case "WITHDRAWN": return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const totalOfferValue = offers.reduce((sum, offer) => sum + Number(offer.offerAmount || 0), 0);
  const averageOfferAmount = offers.length > 0 ? totalOfferValue / offers.length : 0;

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Offers</h1>
            <p className="text-gray-600">Manage property offers and negotiations</p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add Offer
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Offers</p>
                  <p className="text-2xl font-bold">{stats?.total ?? offers.length}</p>
                </div>
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 text-sm font-semibold">{stats?.total ?? offers.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {stats?.pending ?? offers.filter(o => o.status === "PENDING").length}
                  </p>
                </div>
                <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <Clock className="h-4 w-4 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Accepted</p>
                  <p className="text-2xl font-bold text-green-600">
                    {stats?.accepted ?? offers.filter(o => o.status === "ACCEPTED").length}
                  </p>
                </div>
                <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Avg. Offer</p>
                  <p className="text-2xl font-bold text-blue-600">
                    ${offers.length > 0 ? Math.round(averageOfferAmount / 1000) : 0}K
                  </p>
                </div>
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search offers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <OfferFilters filters={filters} onFiltersChange={setFilters} />
            
            <div className="flex items-center border rounded-lg">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="rounded-r-none"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="rounded-l-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Offers Grid/List */}
        <div className={viewMode === "grid" 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
          : "space-y-4"
        }>
          {offers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer as any}
              viewMode={viewMode}
              getStatusColor={getStatusColor}
              getStatusIcon={getStatusIcon}
            />
          ))}
        </div>

        {offers.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Search className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No offers found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || filters.status !== "all" || filters.propertyId !== "all"
                ? "Try adjusting your search or filters"
                : "Get started by adding your first offer"
              }
            </p>
            <Button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Offer
            </Button>
          </div>
        )}

        {/* Add Offer Modal */}
        <AddOfferModal
          open={showAddModal}
          onOpenChange={(open) => {
            setShowAddModal(open);
            if (!open) {
              refetch();
            }
          }}
        />
      </div>
    </MainLayout>
  );
}