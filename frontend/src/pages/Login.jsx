import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom'; 
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, AlertCircle, Eye, EyeOff } from 'lucide-react';

export const Login = () => {

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate(); 

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log("➡️ Tentative de login avec :", username);
      const user = await login(username, password);
      console.log("🔁 Résultat login :", user);
      if (!user) {
        console.error("❌ Erreur lors du login :", err);
        setError('Invalid username or password');
      } else {
        if(user.role == 'admin') {
          navigate('/admin')
        } else {
          navigate('/user/dashboardUser')
        } 
      }
    } catch (err) {
      setError('An error occurred during login');
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%)' }}>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-4">
            <div className="text-center mb-4">
              <div className="bg-primary rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '64px', height: '64px' }}>
                <BookOpen size={32} className="text-white" />
              </div>
              <h2 className="fw-bold text-dark mb-2">Welcome</h2>
              <p className="text-muted">Sign in to your account</p>
            </div>

            <div className="card shadow-lg border-0">
              <div className="card-body p-4">
                <form onSubmit={handleLogin}>
                  {error && (
                    <div className="alert alert-danger d-flex align-items-center" role="alert">
                      <AlertCircle size={20} className="me-2" />
                      <div>{error}</div>
                    </div>
                  )}

                  <div className="mb-3">
                    <label htmlFor="username" className="form-label fw-medium">Username</label>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="form-control form-control-lg"
                      placeholder="Enter your username"
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="password" className="form-label fw-medium">Password</label>
                    <div className="input-group">
                      <input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="form-control form-control-lg"
                        placeholder="Enter your password"
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>


                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary btn-lg w-100 btn-hover"
                  >
                    {loading ? 'Signing in...' : 'Sign in'}
                  </button>
                </form>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
