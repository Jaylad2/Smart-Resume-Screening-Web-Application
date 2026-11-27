import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileText, Upload, BarChart3, Mail, Shield, Zap, Users, Target, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function Home() {
  const { user } = useAuth();

  const recruiterFeatures = [
    { icon: Upload, title: 'Bulk Upload', desc: 'Upload ZIP files with hundreds of resumes at once' },
    { icon: Target, title: 'Smart Ranking', desc: 'AI-powered scoring and ranking against job descriptions' },
    { icon: BarChart3, title: 'Visual Analytics', desc: 'Radar charts, score breakdowns, and skill comparisons' },
    { icon: Mail, title: 'Bulk Email', desc: 'Send personalized emails to shortlisted candidates' },
  ];

  const studentFeatures = [
    { icon: Shield, title: 'ATS Simulator', desc: 'Test your resume against any job description' },
    { icon: Zap, title: 'Real-time Feedback', desc: 'Instant skill extraction and gap analysis' },
    { icon: FileText, title: 'Resume Editor', desc: 'Interactive editor with live skill detection' },
    { icon: BarChart3, title: 'Track Progress', desc: 'Simulation history with score trends' },
  ];

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-500/30 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl"></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 mb-6">
              <Zap className="w-4 h-4 text-accent-300" />
              <span className="text-sm font-medium text-primary-100">AI-Powered Resume Analysis</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6">
              Screen Smarter.<br />
              <span className="text-accent-300">Get Hired Faster.</span>
            </h1>
            <p className="text-lg sm:text-xl text-primary-100 mb-10 max-w-2xl mx-auto">
              ResumeIQ uses intelligent parsing and NLP-based scoring to help recruiters
              find top talent and help students craft ATS-beating resumes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Link to={user.role === 'recruiter' ? '/recruiter' : '/student'} className="btn-accent text-lg py-3 px-8 flex items-center justify-center gap-2">
                  Go to Dashboard <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="bg-white text-primary-700 font-bold py-3 px-8 rounded-lg text-lg hover:bg-gray-100 transition-all shadow-lg flex items-center justify-center gap-2">
                    Get Started Free <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link to="/login" className="border-2 border-white/30 text-white font-semibold py-3 px-8 rounded-lg text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-2">
                    Log In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 60L60 50C120 40 240 20 360 15C480 10 600 20 720 25C840 30 960 30 1080 25C1200 20 1320 10 1380 5L1440 0V60H0Z" fill="#f9fafb"/>
          </svg>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { num: '10K+', label: 'Resumes Screened' },
              { num: '95%', label: 'Accuracy Rate' },
              { num: '50x', label: 'Faster Screening' },
              { num: '500+', label: 'Happy Users' },
            ].map(s => (
              <div key={s.label} className="text-center">
                <p className="text-3xl font-extrabold text-primary-600">{s.num}</p>
                <p className="text-sm text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recruiter Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-primary-50 rounded-full px-4 py-1.5 mb-4">
              <Users className="w-4 h-4 text-primary-600" />
              <span className="text-sm font-semibold text-primary-600">For Recruiters</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Bulk Screening, Supercharged</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto">Upload hundreds of resumes, get ranked results with detailed analytics in seconds.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recruiterFeatures.map(f => (
              <div key={f.title} className="card hover:shadow-md transition-shadow group">
                <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-100 transition-colors">
                  <f.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{f.title}</h3>
                <p className="text-sm text-gray-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Student Features */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-accent-50 rounded-full px-4 py-1.5 mb-4">
              <Target className="w-4 h-4 text-accent-600" />
              <span className="text-sm font-semibold text-accent-600">For Students</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Beat the ATS, Land Interviews</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto">Simulate ATS scans, get actionable feedback, and optimize your resume.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {studentFeatures.map(f => (
              <div key={f.title} className="card hover:shadow-md transition-shadow group">
                <div className="w-12 h-12 bg-accent-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-accent-100 transition-colors">
                  <f.icon className="w-6 h-6 text-accent-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{f.title}</h3>
                <p className="text-sm text-gray-500">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-center text-gray-900 mb-14">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Upload', desc: 'Upload resumes (ZIP for recruiters, single file for students) and your job description.' },
              { step: '02', title: 'Analyze', desc: 'Our engine extracts skills, calculates keyword & semantic scores, and ranks candidates.' },
              { step: '03', title: 'Act', desc: 'View detailed results, compare candidates, export reports, or send bulk emails.' },
            ].map(s => (
              <div key={s.step} className="text-center">
                <div className="w-14 h-14 bg-primary-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 text-lg font-bold">{s.step}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-sm text-gray-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="max-w-3xl mx-auto text-center px-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Ready to Transform Your Hiring?</h2>
          <p className="text-primary-100 text-lg mb-8">Join hundreds of recruiters and students using ResumeIQ.</p>
          <Link to="/register" className="bg-white text-primary-700 font-bold py-3 px-10 rounded-lg text-lg hover:bg-gray-100 transition-all shadow-lg inline-flex items-center gap-2">
            Start For Free <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white">ResumeIQ</span>
          </div>
          <p className="text-sm">&copy; {new Date().getFullYear()} ResumeIQ. Built with React, Node.js & MongoDB.</p>
        </div>
      </footer>
    </div>
  );
}
