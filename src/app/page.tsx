'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useMotionTemplate } from 'framer-motion';
import { 
  Search, 
  SlidersHorizontal, 
  MapPin, 
  User as UserIcon, 
  Award, 
  BookOpen, 
  GraduationCap,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';
import { useStudentSearch } from '@/hooks/useStudentSearch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const REGIONS = [
  { code: 'all', name: 'All Regions' },
  { code: 'YGN', name: 'Yangon (ဆ)' },
  { code: 'MDY', name: 'Mandalay (မ)' },
  { code: 'KCN', name: 'Kachin (က)' },
  { code: 'AYY', name: 'Ayeyarwady (အ)' },
  { code: 'BGO', name: 'Bago (ပ)' },
  { code: 'SGG', name: 'Sagaing (စ)' },
  { code: 'RKH', name: 'Rakhine (ဒ)' },
  { code: 'SHN', name: 'Shan (ရ)' },
  { code: 'KYH', name: 'Kayah (ယ)' },
  { code: 'KYN', name: 'Kayin (လ)' },
  { code: 'CHN', name: 'Chin (ခ)' },
  { code: 'MON', name: 'Mon (ည)' },
  { code: 'TNY', name: 'Tanintharyi (တ)' },
  { code: 'NPT', name: 'Naypyidaw (န)' },
  { code: 'MGY', name: 'Magway (ဖ)' },
  { code: 'I', name: 'International (နခ)' }
];

const SUBJECTS = [
  { id: 'မြန်မာစာ', name: 'Myanmar', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  { id: 'အင်္ဂလိပ်စာ', name: 'English', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  { id: 'သင်္ချာ', name: 'Mathematics', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
  { id: 'ဓာတုဗေဒ', name: 'Chemistry', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  { id: 'ရူပဗေဒ', name: 'Physics', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  { id: 'ဇီဝဗေဒ', name: 'Biology', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  { id: 'ပထဝီဝင်', name: 'Geography', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
  { id: 'သမိုင်း', name: 'History', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' },
  { id: 'ဘောဂဗေဒ', name: 'Economics', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' }
];

export default function Home() {
  const { results, totalCount, loading, error, search } = useStudentSearch();
  const [searchType, setSearchType] = useState<'name' | 'seat'>('name');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [selectedGender, setSelectedGender] = useState('all');
  const [distinctionCount, setDistinctionCount] = useState('any');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [searched, setSearched] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Mouse position tracking values
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Smooth springs for tracking coordinates (slow dampening for soft glowing feel)
  const springX = useSpring(mouseX, { stiffness: 60, damping: 15 });
  const springY = useSpring(mouseY, { stiffness: 60, damping: 15 });

  // Generate CSS radial-gradient string dynamically
  const background = useMotionTemplate`radial-gradient(800px circle at ${springX}px ${springY}px, rgba(245, 158, 11, 0.05), rgba(16, 185, 129, 0.015) 50%, transparent 80%)`;

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  const ITEMS_PER_PAGE = 15;

  const handleSearch = (e?: React.FormEvent, pageToSearch: number = 1) => {
    if (e) e.preventDefault();
    setSearched(true);
    setCurrentPage(pageToSearch);
    search({
      type: searchType,
      term: searchTerm,
      region: selectedRegion,
      gender: selectedGender,
      distinctionCount: distinctionCount,
      distinctionSubjects: selectedSubjects
    }, pageToSearch, ITEMS_PER_PAGE);
  };

  const handleSubjectChange = (subjectId: string, checked: boolean) => {
    if (checked) {
      setSelectedSubjects(prev => [...prev, subjectId]);
    } else {
      setSelectedSubjects(prev => prev.filter(id => id !== subjectId));
    }
  };

  const resetFilters = () => {
    setSelectedRegion('all');
    setSelectedGender('all');
    setDistinctionCount('any');
    setSelectedSubjects([]);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  } as const;

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 100 } }
  } as const;

  return (
    <>
      {/* 0. Glowing Cursor Spotlight Overlay (GPU accelerated dynamic hover, hidden on touch screens) */}
      <motion.div
        className="pointer-events-none fixed inset-0 z-0 hidden lg:block"
        style={{ background }}
      />

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 flex flex-col gap-6">
      
      {/* 1. Header / Hero section */}
      <section className="text-center py-6 md:py-10 flex flex-col items-center gap-3">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="relative mb-2 flex items-center justify-center"
        >
          <div className="absolute inset-0 bg-amber-500/20 rounded-2xl blur-xl animate-pulse" />
          <img 
            src="/logo.png" 
            alt="Finder Logo" 
            className="relative h-20 w-20 md:h-24 md:w-24 object-contain rounded-2xl border border-slate-800/80 bg-[#111827]/80 p-2.5 shadow-2xl"
          />
        </motion.div>

        <motion.div 
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full text-gold text-xs font-semibold uppercase tracking-wider mb-1"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Grade 12 Results Ingested
        </motion.div>
        
        <motion.h1 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-4xl md:text-6xl font-extrabold tracking-tight font-heading bg-gradient-to-r from-amber-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent"
        >
          Finder
        </motion.h1>
        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-slate-400 text-sm md:text-base max-w-xl text-center"
        >
          Search the 2026 High School Matriculation exam results instantly. Clean Unicode matching, Zawgyi auto-conversion, and advanced filters.
        </motion.p>
      </section>

      {/* 2. Main Search Card */}
      <section className="w-full">
        <Card className="bg-[#111827]/70 border-slate-800 backdrop-blur-md shadow-2xl">
          <CardContent className="p-4 md:p-6 flex flex-col gap-4">
            
            {/* Search Mode Toggle & Advanced toggle */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <Tabs 
                value={searchType} 
                onValueChange={(val) => {
                  setSearchType(val as 'name' | 'seat');
                  setSearchTerm('');
                }}
                className="w-full sm:w-auto"
              >
                <TabsList className="bg-[#1F2937]/90 border border-slate-800 grid grid-cols-2 w-full sm:w-[320px]">
                  <TabsTrigger value="name" className="data-[state=active]:bg-amber-500 data-[state=active]:text-zinc-950 font-medium">Search by Name</TabsTrigger>
                  <TabsTrigger value="seat" className="data-[state=active]:bg-amber-500 data-[state=active]:text-zinc-950 font-medium">Search by Seat</TabsTrigger>
                </TabsList>
              </Tabs>
              
              <Button 
                variant="outline" 
                onClick={() => setShowFilters(!showFilters)}
                className={`border-slate-800 hover:bg-slate-800 text-slate-300 font-medium ${showFilters ? 'bg-slate-800 text-white border-amber-500/50' : ''}`}
              >
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                Advanced Filters
                {showFilters ? <ChevronUp className="ml-1.5 h-4 w-4" /> : <ChevronDown className="ml-1.5 h-4 w-4" />}
              </Button>
            </div>

            {/* Main Search Input Form */}
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                <Input 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={searchType === 'name' ? "Enter student name (e.g., မောင်မောင် or Maung Maung)..." : "Enter seat number (e.g., ဆတက 101 or ကတန10)..."}
                  className="pl-11 h-12 bg-[#1F2937]/50 border-slate-800 focus-visible:ring-amber-500 text-slate-100 placeholder:text-slate-500 rounded-lg text-base"
                />
              </div>
              <Button type="submit" className="h-12 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-zinc-950 font-bold rounded-lg shadow-lg shadow-amber-500/10">
                Search
              </Button>
            </form>

            {/* Collapsible Advanced Filters Section */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden border-t border-slate-800/80 pt-4 mt-2 flex flex-col gap-5"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Region Selection */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-amber-500" />
                        State / Region
                      </label>
                      <Select value={selectedRegion} onValueChange={(val) => setSelectedRegion(val || 'all')}>
                        <SelectTrigger className="bg-[#1F2937]/50 border-slate-800 text-slate-300">
                          <SelectValue placeholder="Select region" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-800 text-slate-300">
                          {REGIONS.map(r => (
                            <SelectItem key={r.code} value={r.code} className="focus:bg-amber-500 focus:text-zinc-950">{r.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Gender Selection */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <UserIcon className="h-3.5 w-3.5 text-amber-500" />
                        Gender
                      </label>
                      <div className="grid grid-cols-3 bg-[#1F2937]/50 border border-slate-800 rounded-lg p-1 h-10">
                        {['all', 'male', 'female'].map(g => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setSelectedGender(g)}
                            className={`rounded-md text-xs font-semibold capitalize transition-all ${selectedGender === g ? 'bg-amber-500 text-zinc-950 shadow-md font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Distinction Count Selection */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-amber-500" />
                        Distinction Count
                      </label>
                      <Select value={distinctionCount} onValueChange={(val) => setDistinctionCount(val || 'any')}>
                        <SelectTrigger className="bg-[#1F2937]/50 border-slate-800 text-slate-300">
                          <SelectValue placeholder="Any" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-800 text-slate-300">
                          <SelectItem value="any" className="focus:bg-amber-500 focus:text-zinc-950">Any (0-6)</SelectItem>
                          <SelectItem value="0" className="focus:bg-amber-500 focus:text-zinc-950">0 Distinctions</SelectItem>
                          <SelectItem value="1" className="focus:bg-amber-500 focus:text-zinc-950">1 Distinction</SelectItem>
                          <SelectItem value="2" className="focus:bg-amber-500 focus:text-zinc-950">2 Distinctions</SelectItem>
                          <SelectItem value="3" className="focus:bg-amber-500 focus:text-zinc-950">3 Distinctions</SelectItem>
                          <SelectItem value="4" className="focus:bg-amber-500 focus:text-zinc-950">4 Distinctions</SelectItem>
                          <SelectItem value="5" className="focus:bg-amber-500 focus:text-zinc-950">5 Distinctions</SelectItem>
                          <SelectItem value="6" className="focus:bg-amber-500 focus:text-zinc-950">6 Distinctions (All)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                  </div>

                  {/* Distinction Subjects Checklist */}
                  <div className="flex flex-col gap-2 border-t border-slate-800/50 pt-4">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-amber-500" />
                      Select Distinction Subjects
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-1">
                      {SUBJECTS.map(s => {
                        const isChecked = selectedSubjects.includes(s.id);
                        return (
                          <div 
                            key={s.id} 
                            onClick={() => handleSubjectChange(s.id, !isChecked)}
                            className={`flex items-center space-x-2 border rounded-lg p-2.5 cursor-pointer transition-all ${isChecked ? 'bg-amber-500/10 border-amber-500/40 text-amber-300' : 'bg-[#1F2937]/30 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-300'}`}
                          >
                            <Checkbox 
                              id={`subj-${s.id}`} 
                              checked={isChecked}
                              onCheckedChange={(checked) => handleSubjectChange(s.id, !!checked)}
                              className="border-slate-700 data-[state=checked]:bg-amber-500 data-[state=checked]:text-zinc-950"
                            />
                            <span className="text-xs font-medium select-none">{s.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reset Filters bar */}
                  <div className="flex justify-end pt-2">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={resetFilters}
                      className="text-xs text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 px-2.5 h-8 font-medium"
                    >
                      <RefreshCw className="mr-1.5 h-3 w-3" />
                      Reset Filters
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </CardContent>
        </Card>
      </section>

      {/* 3. Loading, Error, and Results States */}
      <section className="flex-1 flex flex-col gap-4">
        
        {/* Loading shimmer card skeleton layout */}
        {loading && (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="bg-[#111827]/40 border-slate-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-2 flex-1">
                  <Skeleton className="h-6 w-48 bg-slate-800" />
                  <div className="flex gap-2">
                    <Skeleton className="h-4 w-16 bg-slate-800" />
                    <Skeleton className="h-4 w-24 bg-slate-800" />
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <Skeleton className="h-5.5 w-16 bg-slate-800" />
                  <Skeleton className="h-5.5 w-16 bg-slate-800" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Error Callout */}
        {error && !loading && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-center text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Empty State */}
        {searched && results.length === 0 && !loading && !error && (
          <Card className="bg-[#111827]/30 border-slate-800/80 border-dashed py-16 flex flex-col items-center justify-center text-center">
            <GraduationCap className="h-12 w-12 text-slate-600 mb-3" />
            <h3 className="text-lg font-bold text-slate-300 mb-1">No Results Found</h3>
            <p className="text-slate-500 text-sm max-w-sm">
              We couldn't find any students matching your criteria. Try adjusting spelling or region filters.
            </p>
          </Card>
        )}

        {/* Results Listings */}
        {results.length > 0 && !loading && !error && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1 text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Student Search Results</span>
              <span>Total: {totalCount.toLocaleString()} matched</span>
            </div>

            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="flex flex-col gap-3"
            >
              {results.map((student, index) => {
                const totalDistinctions = student.distinctions?.length || 0;
                return (
                  <motion.div key={index} variants={itemVariants}>
                    <Card className="bg-[#111827]/50 border-slate-800 hover:border-slate-700/80 transition-all hover:shadow-lg hover:shadow-amber-500/[0.02] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <h4 className="text-lg font-bold text-slate-100 tracking-tight font-heading leading-tight">
                            {student.student_name}
                          </h4>
                          {totalDistinctions > 0 && (
                            <Badge className="bg-amber-500 text-zinc-950 font-extrabold text-[10px] px-1.5 py-0.5 rounded-md uppercase tracking-wider shrink-0 shadow-md select-none">
                              {totalDistinctions} D
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-amber-500/80" />
                            Region: {REGIONS.find(r => r.code === student.region)?.name || student.region}
                          </span>
                          <span className="text-slate-600 select-none">•</span>
                          <span className="flex items-center gap-1 font-mono tracking-wide bg-slate-800/40 border border-slate-800/80 px-2 py-0.5 rounded text-amber-300">
                            Seat: {student.seat_prefix} {student.seat_number}
                          </span>
                        </div>
                      </div>

                      {/* Subject Distinction Badges */}
                      {student.distinctions && student.distinctions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {student.distinctions.map(dist => {
                            const subj = SUBJECTS.find(s => s.id === dist);
                            return (
                              <Badge 
                                key={dist} 
                                variant="outline"
                                className={`text-[10px] font-bold px-2 py-0.5 border rounded-full capitalize shadow-sm select-none ${subj?.color || 'bg-slate-800/50 text-slate-300 border-slate-700'}`}
                              >
                                {subj?.name || dist}
                              </Badge>
                            );
                          })}
                        </div>
                      )}
                      
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Pagination Controls */}
            {Math.ceil(totalCount / ITEMS_PER_PAGE) > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/80 pt-4 mt-2">
                <div className="text-slate-500 text-xs">
                  Showing <span className="font-semibold text-slate-300">{Math.min(totalCount, (currentPage - 1) * ITEMS_PER_PAGE + 1)}-{Math.min(totalCount, currentPage * ITEMS_PER_PAGE)}</span> of <span className="font-semibold text-slate-300">{totalCount.toLocaleString()}</span> students
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={currentPage === 1 || loading}
                    onClick={() => handleSearch(undefined, currentPage - 1)}
                    className="h-8 text-xs border-slate-800 bg-[#111827]/40 hover:bg-slate-800 text-slate-300"
                  >
                    Previous
                  </Button>
                  
                  <span className="text-slate-400 text-xs px-2 select-none">
                    Page <span className="font-semibold text-slate-200">{currentPage}</span> of <span className="font-semibold text-slate-200">{Math.ceil(totalCount / ITEMS_PER_PAGE)}</span>
                  </span>

                  <Button
                    variant="outline"
                    disabled={currentPage === Math.ceil(totalCount / ITEMS_PER_PAGE) || loading}
                    onClick={() => handleSearch(undefined, currentPage + 1)}
                    className="h-8 text-xs border-slate-800 bg-[#111827]/40 hover:bg-slate-800 text-slate-300"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

      </section>
    </main>
    </>
  );
}
