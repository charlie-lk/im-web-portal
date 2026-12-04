/**
 * Authentication Service
 */

app.factory('authService', ['$http', 'API_URL', function($http, API_URL) {
  var TOKEN_KEY = 'edu_stream_token';
  var USER_KEY = 'edu_stream_user';

  return {
    getToken: function() {
      return localStorage.getItem(TOKEN_KEY);
    },

    getUser: function() {
      var userStr = localStorage.getItem(USER_KEY);
      if (userStr) {
        try {
          return JSON.parse(userStr);
        } catch (e) {
          return null;
        }
      }
      return null;
    },

    setSession: function(token, user) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },

    clearSession: function() {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },

    isLoggedIn: function() {
      return !!localStorage.getItem(TOKEN_KEY);
    },

    isAdmin: function() {
      var user = this.getUser();
      return user && user.role === 'admin';
    },

    isStudent: function() {
      var user = this.getUser();
      return user && user.role === 'student';
    },

    // Student Registration Flows
    studentRequestRegisterOTP: function(name, phone) {
      return $http.post(API_URL + '/auth/student/register-otp', { name: name, phone: phone });
    },

    studentVerifyRegisterOTP: function(name, phone, otp) {
      return $http.post(API_URL + '/auth/student/register-verify', { name: name, phone: phone, otp: otp });
    },

    // Student Login Flows
    studentRequestLoginOTP: function(phone) {
      return $http.post(API_URL + '/auth/student/login-otp', { phone: phone });
    },

    studentVerifyLoginOTP: function(phone, otp) {
      return $http.post(API_URL + '/auth/student/login-verify', { phone: phone, otp: otp });
    },

    // Resend OTP
    resendOTP: function(phone, purpose) {
      return $http.post(API_URL + '/auth/student/resend-otp', { phone: phone, purpose: purpose });
    },

    // Admin Login Flow
    adminLogin: function(identifier, password) {
      return $http.post(API_URL + '/auth/admin/login', { identifier: identifier, password: password });
    },

    // Current User
    getMe: function() {
      return $http.get(API_URL + '/auth/me');
    },

    // Update Profile
    updateProfile: function(name) {
      return $http.put(API_URL + '/auth/profile', { name: name });
    },

    // Logout
    logout: function() {
      this.clearSession();
      return $http.post(API_URL + '/auth/logout');
    }
  };
}]);
