/**
 * Admin Course Management Controller
 */

app.controller('AdminCoursesController', ['$scope', 'courseService', 'notifyService', function($scope, courseService, notifyService) {
  $scope.loading = true;
  $scope.courses = [];
  $scope.showModal = false;
  $scope.isEditing = false;
  $scope.saving = false;
  $scope.searchQuery = '';

  $scope.currentCourse = {
    id: null,
    title: '',
    description: '',
    category: 'Information Technology',
    thumbnail_path: '',
    is_published: 1
  };

  $scope.categories = [
    'Information Technology',
    'Mathematics',
    'Science',
    'Web Development',
    'Programming',
    'English',
    'Commerce'
  ];

  $scope.loadCourses = function() {
    $scope.loading = true;
    var params = {};
    if ($scope.searchQuery) params.search = $scope.searchQuery;

    courseService.adminGetAllCourses(params)
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.courses = res.data.data.courses || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load courses:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.openCreateModal = function() {
    $scope.isEditing = false;
    $scope.currentCourse = {
      id: null,
      title: '',
      description: '',
      category: 'Information Technology',
      thumbnail_path: '/uploads/thumbnails/ict.svg',
      is_published: 1
    };
    $scope.showModal = true;
  };

  $scope.openEditModal = function(course) {
    $scope.isEditing = true;
    $scope.currentCourse = angular.copy(course);
    $scope.showModal = true;
  };

  $scope.closeModal = function() {
    $scope.showModal = false;
  };

  $scope.saveCourse = function() {
    if (!$scope.currentCourse.title || !$scope.currentCourse.title.trim()) {
      notifyService.error('කරුණාකර Course Title එක ඇතුළත් කරන්න.');
      return;
    }

    $scope.saving = true;

    if ($scope.isEditing) {
      courseService.adminUpdateCourse($scope.currentCourse.id, $scope.currentCourse)
        .then(function(res) {
          notifyService.success(res.data.message || 'පාඨමාලාව සාර්ථකව යාවත්කාලීන විය!');
          $scope.closeModal();
          $scope.loadCourses();
        })
        .catch(function(err) {
          notifyService.error('පාඨමාලාව යාවත්කාලීන කිරීමට නොහැකි විය.');
        })
        .finally(function() {
          $scope.saving = false;
        });
    } else {
      courseService.adminCreateCourse($scope.currentCourse)
        .then(function(res) {
          notifyService.success(res.data.message || 'පාඨමාලාව සාර්ථකව නිර්මාණය කරන ලදි!');
          $scope.closeModal();
          $scope.loadCourses();
        })
        .catch(function(err) {
          notifyService.error('පාඨමාලාව නිර්මාණය කිරීමට නොහැකි විය.');
        })
        .finally(function() {
          $scope.saving = false;
        });
    }
  };

  $scope.togglePublish = function(course) {
    var newStatus = course.is_published ? 0 : 1;
    courseService.adminUpdateCourse(course.id, { is_published: newStatus })
      .then(function(res) {
        course.is_published = newStatus;
        notifyService.success(newStatus ? 'පාඨමාලාව Publish කරන ලදි.' : 'පාඨමාලාව Unpublish කරන ලදි.');
      })
      .catch(function() {
        notifyService.error('තත්වය වෙනස් කිරීමට නොහැකි විය.');
      });
  };

  $scope.deleteCourse = function(course) {
    if (confirm('මෙම පාඨමාලාව (' + course.title + ') සහ ඊට අදාළ සියලුම පාඩම් ඉවත් කිරීමට ඔබට සහතිකද?')) {
      courseService.adminDeleteCourse(course.id)
        .then(function(res) {
          notifyService.success(res.data.message || 'පාඨමාලාව සාර්ථකව ඉවත් කරන ලදි.');
          $scope.loadCourses();
        })
        .catch(function(err) {
          notifyService.error('පාඨමාලාව ඉවත් කිරීමට නොහැකි විය.');
        });
    }
  };

  $scope.loadCourses();
}]);
