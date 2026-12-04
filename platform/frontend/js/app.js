/**
 * Premium Sinhala Educational Video Streaming Platform
 * AngularJS 1.x Application Module
 */

var app = angular.module('eduStreamApp', ['ngRoute']);

// API Base URL Constant
app.constant('API_URL', 'http://localhost:3000/api');

// HTTP Interceptor for JWT Authorization
app.factory('authInterceptor', ['$q', '$location', function($q, $location) {
  return {
    request: function(config) {
      var token = localStorage.getItem('edu_stream_token');
      if (token && config.url.indexOf('/api') !== -1) {
        config.headers.Authorization = 'Bearer ' + token;
      }
      return config;
    },
    responseError: function(response) {
      if (response.status === 401) {
        // Clear invalid token
        localStorage.removeItem('edu_stream_token');
        localStorage.removeItem('edu_stream_user');
        
        var path = $location.path();
        if (path.indexOf('/admin') !== -1 && path !== '/admin/login') {
          $location.path('/admin/login');
        } else if (path !== '/student/login' && path !== '/student/register' && path !== '/' && path !== '/courses') {
          $location.path('/student/login');
        }
      }
      return $q.reject(response);
    }
  };
}]);

app.config(['$httpProvider', function($httpProvider) {
  $httpProvider.interceptors.push('authInterceptor');
}]);

// Global Run Block: Auth Route Guards & Navbar State
app.run(['$rootScope', '$location', 'authService', function($rootScope, $location, authService) {
  $rootScope.currentUser = authService.getUser();
  $rootScope.isMobileMenuOpen = false;

  $rootScope.toggleMobileMenu = function() {
    $rootScope.isMobileMenuOpen = !$rootScope.isMobileMenuOpen;
  };

  $rootScope.closeMobileMenu = function() {
    $rootScope.isMobileMenuOpen = false;
  };

  $rootScope.logout = function() {
    authService.logout();
    $rootScope.currentUser = null;
    $rootScope.closeMobileMenu();
    $location.path('/student/login');
  };

  // Route security check on each route change
  $rootScope.$on('$routeChangeStart', function(event, next) {
    $rootScope.closeMobileMenu();

    if (!next) return;

    var currentUser = authService.getUser();
    $rootScope.currentUser = currentUser;

    // Student protected routes
    if (next.requiresStudent) {
      if (!currentUser || currentUser.role !== 'student') {
        event.preventDefault();
        $location.path('/student/login');
      }
    }

    // Admin protected routes
    if (next.requiresAdmin) {
      if (!currentUser || currentUser.role !== 'admin') {
        event.preventDefault();
        $location.path('/admin/login');
      }
    }
  });
}]);

// Touch Swipe Directive for Carousels and Sliders
app.directive('touchSwipe', function() {
  return {
    restrict: 'A',
    link: function(scope, element) {
      var startX = 0;
      var startY = 0;
      element.on('touchstart', function(e) {
        if (e.touches && e.touches.length > 0) {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        }
      });
      element.on('touchend', function(e) {
        if (e.changedTouches && e.changedTouches.length > 0) {
          var endX = e.changedTouches[0].clientX;
          var endY = e.changedTouches[0].clientY;
          var diffX = startX - endX;
          var diffY = startY - endY;
          // Only trigger if horizontal swipe is greater than vertical (not scrolling)
          if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
            scope.$apply(function() {
              if (diffX > 0) {
                if (scope.nextSlide) scope.nextSlide();
              } else {
                if (scope.prevSlide) scope.prevSlide();
              }
            });
          }
        }
      });
    }
  };
});
