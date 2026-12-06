"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  GraduationCap,
  Plus,
  Search,
  MapPin,
  Globe,
  RefreshCw,
  Edit3,
  Trash2,
  X,
  Save,
  BookOpen,
  Upload,
  ImageIcon,
  Award,
  DollarSign,
  FileText,
  Star,
  Eye,
  EyeOff,
} from "lucide-react";

interface Country {
  id: string;
  name: string;
  currencySymbol: string;
}

interface University {
  id: string;
  name: string;
  slug: string;
  locationCity: string;
  globalRanking: number | null;
  approxTuitionYearly: number;
  approxLivingYearly: number;
  overview: string;
  admissionReqs: string;
  scholarshipInfo: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  isPartner: boolean;
  isPublished: boolean;
  country: {
    id: string;
    name: string;
    currencySymbol: string;
  };
  _count: {
    courses: number;
  };
}

interface UniversityFormData {
  name: string;
  countryId: string;
  locationCity: string;
  globalRanking: string;
  approxTuitionYearly: string;
  approxLivingYearly: string;
  overview: string;
  admissionReqs: string;
  scholarshipInfo: string;
  logoUrl: string;
  bannerUrl: string;
  isPartner: boolean;
  isPublished: boolean;
}

const EMPTY_FORM: UniversityFormData = {
  name: "",
  countryId: "",
  locationCity: "",
  globalRanking: "",
  approxTuitionYearly: "25000",
  approxLivingYearly: "12000",
  overview: "",
  admissionReqs: "",
  scholarshipInfo: "",
  logoUrl: "",
  bannerUrl: "",
  isPartner: true,
  isPublished: true,
};

// Reusable image upload component
function ImageUploader({
  label,
  value,
  onChange,
  folder,
  aspect = "landscape",
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  aspect?: "landscape" | "square";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.success) {
        onChange(data.url);
      } else {
        setError(data.error || "Upload failed");
      }
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <label className="block text-slate-700 font-semibold mb-1.5 text-xs">{label}</label>
      
      {/* Preview */}
      {value && (
        <div className={`relative mb-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 ${
          aspect === "landscape" ? "h-32" : "h-20 w-20"
        }`}>
          <Image
            src={value}
            alt="Preview"
            fill
            className="object-cover"
          />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-900/70 text-white hover:bg-rose-600 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      
      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder="/universities/campus.webp or upload →"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {uploading ? "Uploading..." : "Upload"}
        </button>
      </div>
      {error && <p className="text-rose-600 text-[11px] mt-1">{error}</p>}
    </div>
  );
}

function UniLogo({ logoUrl }: { logoUrl: string | null }) {
  const [hasError, setHasError] = useState(false);

  if (!logoUrl || hasError) {
    return (
      <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
        <GraduationCap className="w-4 h-4 text-sky-600" />
      </div>
    );
  }

  return (
    <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 shrink-0 relative bg-white">
      <Image
        src={logoUrl}
        alt=""
        fill
        className="object-contain p-0.5"
        onError={() => setHasError(true)}
      />
    </div>
  );
}

export default function AdminUniversitiesPage() {
  const [universities, setUniversities] = useState<University[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUni, setEditingUni] = useState<University | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [courseModalUni, setCourseModalUni] = useState<University | null>(null);
  const [quickCourseForm, setQuickCourseForm] = useState({
    title: "",
    degreeLevel: "MASTER",
    durationMonths: "24",
    tuitionFee: "25000",
    overview: "",
  });
  const [quickCourseError, setQuickCourseError] = useState<string | null>(null);
  const [quickCourseSaving, setQuickCourseSaving] = useState(false);

  // Forms
  const [addForm, setAddForm] = useState<UniversityFormData>({ ...EMPTY_FORM });
  const [editForm, setEditForm] = useState<UniversityFormData>({ ...EMPTY_FORM });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [uniRes, countryRes] = await Promise.all([
        fetch("/api/admin/universities"),
        fetch("/api/admin/countries"),
      ]);

      const [uniData, countryData] = await Promise.all([
        uniRes.json(),
        countryRes.json(),
      ]);

      if (uniData.success) setUniversities(uniData.universities);
      if (countryData.success) {
        setCountries(countryData.countries);
        if (countryData.countries.length > 0) {
          setAddForm((prev) => ({ ...prev, countryId: countryData.countries[0].id }));
        }
      }
    } catch (err) {
      console.error("Failed to load university catalog:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchData]);

  // Create University
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/universities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      const data = await res.json();
      if (data.success) {
        setUniversities([data.university, ...universities]);
        setShowAddModal(false);
        setAddForm({
          ...EMPTY_FORM,
          countryId: countries[0]?.id || "",
        });
      }
    } catch (err) {
      console.error("Failed to create university:", err);
    }
  };

  // Edit University
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUni) return;

    try {
      const res = await fetch(`/api/admin/universities/${editingUni.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (data.success) {
        setUniversities((prev) =>
          prev.map((u) => (u.id === data.university.id ? data.university : u))
        );
        setEditingUni(null);
      }
    } catch (err) {
      console.error("Failed to edit university:", err);
    }
  };

  // Delete University
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/universities/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setUniversities((prev) => prev.filter((u) => u.id !== id));
        setDeleteConfirmId(null);
      }
    } catch (err) {
      console.error("Failed to delete university:", err);
    }
  };

  // Add Course directly to a specific University
  const handleQuickCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseModalUni) return;
    setQuickCourseError(null);
    setQuickCourseSaving(true);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...quickCourseForm,
          universityId: courseModalUni.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setUniversities((prev) =>
          prev.map((u) =>
            u.id === courseModalUni.id
              ? { ...u, _count: { courses: (u._count?.courses || 0) + 1 } }
              : u
          )
        );
        setCourseModalUni(null);
        setQuickCourseForm({
          title: "",
          degreeLevel: "MASTER",
          durationMonths: "24",
          tuitionFee: "25000",
          overview: "",
        });
      } else {
        setQuickCourseError(data.error || "Failed to add course.");
      }
    } catch {
      setQuickCourseError("Network error while creating course.");
    } finally {
      setQuickCourseSaving(false);
    }
  };

  const filtered = universities.filter(
    (uni) =>
      uni.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      uni.country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      uni.locationCity.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Shared form fields renderer
  const renderFormFields = (
    form: UniversityFormData,
    setForm: React.Dispatch<React.SetStateAction<UniversityFormData>>,
    isEdit = false
  ) => (
    <>
      {/* University Name */}
      <div>
        <label className="block text-slate-700 font-semibold mb-1 text-xs">University Name *</label>
        <input
          type="text"
          required
          placeholder="e.g. University of Manchester"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
        />
      </div>

      {/* Country & City */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-slate-700 font-semibold mb-1 text-xs">Destination Country</label>
          <select
            value={form.countryId}
            onChange={(e) => setForm({ ...form, countryId: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
          >
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-700 font-semibold mb-1 text-xs">Campus City *</label>
          <input
            type="text"
            required
            placeholder="e.g. Manchester"
            value={form.locationCity}
            onChange={(e) => setForm({ ...form, locationCity: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Ranking, Tuition, Living */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-slate-700 font-semibold mb-1 text-xs">
            <Award className="w-3 h-3 inline mr-1 text-amber-500" />
            Global Ranking
          </label>
          <input
            type="number"
            placeholder="e.g. 28"
            value={form.globalRanking}
            onChange={(e) => setForm({ ...form, globalRanking: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
          />
        </div>
        <div>
          <label className="block text-slate-700 font-semibold mb-1 text-xs">
            <DollarSign className="w-3 h-3 inline mr-1 text-emerald-500" />
            Tuition / Yr
          </label>
          <input
            type="number"
            placeholder="25000"
            value={form.approxTuitionYearly}
            onChange={(e) => setForm({ ...form, approxTuitionYearly: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
          />
        </div>
        <div>
          <label className="block text-slate-700 font-semibold mb-1 text-xs">
            <DollarSign className="w-3 h-3 inline mr-1 text-blue-500" />
            Living / Yr
          </label>
          <input
            type="number"
            placeholder="12000"
            value={form.approxLivingYearly}
            onChange={(e) => setForm({ ...form, approxLivingYearly: e.target.value })}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Logo & Banner Image Upload */}
      <div className="grid grid-cols-2 gap-3">
        <ImageUploader
          label="University Logo"
          value={form.logoUrl}
          onChange={(url) => setForm({ ...form, logoUrl: url })}
          folder="universities"
          aspect="square"
        />
        <ImageUploader
          label="Campus Banner Image"
          value={form.bannerUrl}
          onChange={(url) => setForm({ ...form, bannerUrl: url })}
          folder="universities"
          aspect="landscape"
        />
      </div>

      {/* Overview */}
      <div>
        <label className="block text-slate-700 font-semibold mb-1 text-xs">
          <FileText className="w-3 h-3 inline mr-1 text-slate-400" />
          Overview Description *
        </label>
        <textarea
          required
          rows={3}
          placeholder="A comprehensive overview of the university, its academic strengths, campus life, and international student support..."
          value={form.overview}
          onChange={(e) => setForm({ ...form, overview: e.target.value })}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
        />
      </div>

      {/* Admission Requirements */}
      <div>
        <label className="block text-slate-700 font-semibold mb-1 text-xs">
          <BookOpen className="w-3 h-3 inline mr-1 text-sky-500" />
          Admission Requirements
        </label>
        <textarea
          rows={2}
          placeholder="Minimum GPA, English proficiency (IELTS/TOEFL), SOP, LOR, portfolio requirements..."
          value={form.admissionReqs}
          onChange={(e) => setForm({ ...form, admissionReqs: e.target.value })}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
        />
      </div>

      {/* Scholarship Info */}
      <div>
        <label className="block text-slate-700 font-semibold mb-1 text-xs">
          <Star className="w-3 h-3 inline mr-1 text-amber-500" />
          Scholarship Information
        </label>
        <textarea
          rows={2}
          placeholder="Merit-based scholarships, need-based aid, application deadlines, eligibility criteria..."
          value={form.scholarshipInfo}
          onChange={(e) => setForm({ ...form, scholarshipInfo: e.target.value })}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-xs focus:bg-white focus:outline-none focus:border-sky-500"
        />
      </div>

      {/* Toggle Row */}
      <div className="flex items-center gap-6 pt-1">
        <label className="flex items-center gap-2 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={form.isPartner}
            onChange={(e) => setForm({ ...form, isPartner: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
          />
          <span className="font-medium text-slate-700">Official Partner University</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-xs">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span className="font-medium text-slate-700 flex items-center gap-1">
            {form.isPublished ? <Eye className="w-3 h-3 text-emerald-600" /> : <EyeOff className="w-3 h-3 text-slate-400" />}
            Published (Visible on site)
          </span>
        </label>
      </div>
    </>
  );

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200/90 p-6 rounded-3xl shadow-sm">
        <div>
          <h1 className="text-2xl font-heading font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-sky-600" />
            University Catalog CMS
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Full CRUD control over partner universities, images, admission requirements, and scholarships
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 shadow-xs transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-sky-600" : ""}`} />
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center gap-2 transition-all shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add University</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 ml-2" />
        <input
          type="text"
          placeholder="Search by university name, destination country, or city..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-transparent border-none text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Universities Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-sky-600 mb-2" />
            <p className="text-sm">Loading university catalog...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <GraduationCap className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700">No Universities in Database</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
              No institution records found. Connect your database and click &quot;Add University&quot; above to configure your partner directory.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50/90 text-xs uppercase font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">University</th>
                  <th className="px-6 py-4">Country & City</th>
                  <th className="px-6 py-4">Global Rank</th>
                  <th className="px-6 py-4">Tuition Fee / Yr</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Courses</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((uni) => (
                  <tr key={uni.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <UniLogo logoUrl={uni.logoUrl} />
                        <div>
                          <span className="font-semibold text-slate-900 block">{uni.name}</span>
                          {uni.isPartner && (
                            <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider">Partner</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-800 flex items-center gap-1.5 font-medium">
                        <Globe className="w-3.5 h-3.5 text-sky-600" />
                        {uni.country.name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {uni.locationCity}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-amber-600">
                      {uni.globalRanking ? `#${uni.globalRanking}` : "Unranked"}
                    </td>
                    <td className="px-6 py-4 font-semibold text-emerald-700">
                      {uni.country.currencySymbol}
                      {uni.approxTuitionYearly.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      {uni.isPublished ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px] font-bold text-emerald-700">
                          <Eye className="w-3 h-3" /> Live
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full text-[11px] font-bold text-slate-500">
                          <EyeOff className="w-3 h-3" /> Draft
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/courses?universityId=${uni.id}`}
                          className="inline-flex items-center gap-1 bg-slate-100 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:text-sky-700 transition-colors"
                          title="View courses for this university"
                        >
                          <BookOpen className="w-3 h-3 text-sky-600" />
                          {uni._count?.courses || 0}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setCourseModalUni(uni);
                            setQuickCourseError(null);
                            setQuickCourseForm({
                              title: "",
                              degreeLevel: "MASTER",
                              durationMonths: "24",
                              tuitionFee: uni.approxTuitionYearly.toString(),
                              overview: "",
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-semibold transition-colors"
                          title={`Add course to ${uni.name}`}
                        >
                          <Plus className="w-3 h-3" />
                          Add
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => {
                          setEditingUni(uni);
                          setEditForm({
                            name: uni.name,
                            countryId: uni.country.id,
                            locationCity: uni.locationCity,
                            globalRanking: uni.globalRanking?.toString() || "",
                            approxTuitionYearly: uni.approxTuitionYearly.toString(),
                            approxLivingYearly: uni.approxLivingYearly.toString(),
                            overview: uni.overview || "",
                            admissionReqs: uni.admissionReqs || "",
                            scholarshipInfo: uni.scholarshipInfo || "",
                            logoUrl: uni.logoUrl || "",
                            bannerUrl: uni.bannerUrl || "",
                            isPartner: uni.isPartner,
                            isPublished: uni.isPublished,
                          });
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 border border-transparent hover:border-sky-200 transition-colors"
                        title="Edit University"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(uni.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                        title="Delete University"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD UNIVERSITY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6 shrink-0">
              <h3 className="text-lg font-heading font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-sky-600" />
                Add Partner University
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              {renderFormFields(addForm, setAddForm)}

              <div className="pt-2 flex gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl shadow-xs transition-colors"
                >
                  Save University
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT UNIVERSITY MODAL */}
      {editingUni && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6 shrink-0">
              <h3 className="text-lg font-heading font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-sky-600" />
                Edit University
              </h3>
              <button onClick={() => setEditingUni(null)} className="text-slate-400 hover:text-slate-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              {renderFormFields(editForm, setEditForm, true)}

              <div className="pt-2 flex gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUni(null)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK ADD COURSE TO UNIVERSITY MODAL */}
      {courseModalUni && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-heading font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-600" />
                  Add Course to University
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">{courseModalUni.name}</p>
              </div>
              <button onClick={() => setCourseModalUni(null)} className="text-slate-400 hover:text-slate-700 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickCreateCourse} className="space-y-4 text-xs">
              {quickCourseError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  {quickCourseError}
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. M.Sc. Data Science & AI"
                  value={quickCourseForm.title}
                  onChange={(e) => setQuickCourseForm({ ...quickCourseForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Level</label>
                  <select
                    value={quickCourseForm.degreeLevel}
                    onChange={(e) => setQuickCourseForm({ ...quickCourseForm, degreeLevel: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="MASTER">MASTER</option>
                    <option value="BACHELOR">BACHELOR</option>
                    <option value="MBA">MBA</option>
                    <option value="PHD">PHD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Duration (Mos)</label>
                  <input
                    type="number"
                    value={quickCourseForm.durationMonths}
                    onChange={(e) => setQuickCourseForm({ ...quickCourseForm, durationMonths: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Tuition ({courseModalUni.country.currencySymbol})
                  </label>
                  <input
                    type="number"
                    value={quickCourseForm.tuitionFee}
                    onChange={(e) => setQuickCourseForm({ ...quickCourseForm, tuitionFee: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Program Overview</label>
                <textarea
                  rows={2}
                  placeholder="Degree curriculum highlights..."
                  value={quickCourseForm.overview}
                  onChange={(e) => setQuickCourseForm({ ...quickCourseForm, overview: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setCourseModalUni(null)}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quickCourseSaving}
                  className="w-1/2 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-xs transition-colors disabled:opacity-50"
                >
                  {quickCourseSaving ? "Saving..." : "Save Program"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-rose-200 rounded-3xl w-full max-w-sm p-6 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-heading font-bold text-slate-900">Delete University?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently delete this university and its associated degree courses from the database.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="w-1/2 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
