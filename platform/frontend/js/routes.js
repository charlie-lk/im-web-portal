/**
 * Application Routing Configuration
 */

app.config(['$routeProvider', function($routeProvider) {
  $routeProvider
    // Public / Home
    .when('/', {
      templateUrl: 'views/home.html',
      controller: 'HomeController'
    })

    // Student Authentication
    .when('/student/register', {
      templateUrl: 'views/student-register.html',
      controller: 'StudentAuthController'
    })
    .when('/student/login', {
      templateUrl: 'views/student-login.html',
      controller: 'StudentAuthController'
    })

    // Student Portal
    .when('/student/dashboard', {
      templateUrl: 'views/student-dashboard.html',
      controller: 'StudentDashboardController',
      requiresStudent: true
    })
    .when('/courses', {
      templateUrl: 'views/courses.html',
      controller: 'CoursesController'
    })
    .when('/courses/:id', {
      templateUrl: 'views/course-detail.html',
      controller: 'CourseDetailController'
    })
    .when('/lessons/:id', {
      templateUrl: 'views/video-player.html',
      controller: 'VideoPlayerController',
      requiresStudent: true
    })
    .when('/history', {
      templateUrl: 'views/watch-history.html',
      controller: 'WatchHistoryController',
      requiresStudent: true
    })
    .when('/profile', {
      templateUrl: 'views/profile.html',
      controller: 'ProfileController',
      requiresStudent: true
    })

    // Admin Portal
    .when('/admin/login', {
      templateUrl: 'views/admin-login.html',
      controller: 'AdminAuthController'
    })
    .when('/admin/dashboard', {
      templateUrl: 'views/admin-dashboard.html',
      controller: 'AdminDashboardController',
      requiresAdmin: true
    })
    .when('/admin/courses', {
      templateUrl: 'views/admin-courses.html',
      controller: 'AdminCoursesController',
      requiresAdmin: true
    })
    .when('/admin/lessons', {
      templateUrl: 'views/admin-lessons.html',
      controller: 'AdminLessonsController',
      requiresAdmin: true
    })
    .when('/admin/videos', {
      templateUrl: 'views/admin-videos.html',
      controller: 'AdminVideosController',
      requiresAdmin: true
    })
    .when('/admin/students', {
      templateUrl: 'views/admin-students.html',
      controller: 'AdminStudentsController',
      requiresAdmin: true
    })

    // Fallback
    .otherwise({
      redirectTo: '/'
    });
}]);
