/**
 * Admin Lesson Management Controller
 */

app.controller('AdminLessonsController', ['$scope', 'courseService', 'adminService', 'notifyService', 
function($scope, courseService, adminService, notifyService) {
  $scope.loading = true;
  $scope.courses = [];
  $scope.lessons = [];
  $scope.availableVideos = [];
  $scope.selectedCourseId = '';
  $scope.showModal = false;
  $scope.isEditing = false;
  $scope.saving = false;

  $scope.currentLesson = {
    id: null,
    course_id: null,
    title: '',
    description: '',
    video_path: '',
    duration_seconds: 180,
    lesson_order: 1,
    is_published: 1,
    is_sample: 0
  };

  $scope.init = function() {
    // 1. Load courses for selector
    courseService.adminGetAllCourses()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.courses = res.data.data.courses || [];
          if ($scope.courses.length > 0) {
            $scope.selectedCourseId = $scope.courses[0].id.toString();
            $scope.loadLessons();
          }
        }
      });

    // 2. Load available uploaded videos
    adminService.getVideos()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.availableVideos = res.data.data.videos || [];
        }
      });
  };

  $scope.loadLessons = function() {
    $scope.loading = true;
    courseService.adminGetLessons($scope.selectedCourseId)
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.lessons = res.data.data.lessons || [];
        }
      })
      .catch(function(err) {
        console.error('Failed to load lessons:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  $scope.openCreateModal = function() {
    $scope.isEditing = false;
    $scope.currentLesson = {
      id: null,
      course_id: parseInt($scope.selectedCourseId, 10),
      title: '',
      description: '',
      video_path: $scope.availableVideos.length > 0 ? $scope.availableVideos[0].video_path : '/uploads/videos/demo-sample.mp4',
      duration_seconds: 180,
      lesson_order: $scope.lessons.length + 1,
      is_published: 1,
      is_sample: 0
    };
    $scope.showModal = true;
  };

  $scope.openEditModal = function(lesson) {
    $scope.isEditing = true;
    $scope.currentLesson = angular.copy(lesson);
    $scope.showModal = true;
  };

  $scope.closeModal = function() {
    $scope.showModal = false;
  };

  $scope.saveLesson = function() {
    if (!$scope.currentLesson.title || !$scope.currentLesson.title.trim()) {
      notifyService.error('කරුණාකර Lesson Title එක ඇතුළත් කරන්න.');
      return;
    }

    $scope.saving = true;

    if ($scope.isEditing) {
      courseService.adminUpdateLesson($scope.currentLesson.id, $scope.currentLesson)
        .then(function(res) {
          notifyService.success(res.data.message || 'පාඩම සාර්ථකව යාවත්කාලීන විය!');
          $scope.closeModal();
          $scope.loadLessons();
        })
        .catch(function(err) {
          notifyService.error('පාඩම යාවත්කාලීන කිරීමට නොහැකි විය.');
        })
        .finally(function() {
          $scope.saving = false;
        });
    } else {
      courseService.adminCreateLesson($scope.currentLesson)
        .then(function(res) {
          notifyService.success(res.data.message || 'පාඩම සාර්ථකව නිර්මාණය කරන ලදි!');
          $scope.closeModal();
          $scope.loadLessons();
        })
        .catch(function(err) {
          notifyService.error('පාඩම නිර්මාණය කිරීමට නොහැකි විය.');
        })
        .finally(function() {
          $scope.saving = false;
        });
    }
  };

  $scope.togglePublish = function(lesson) {
    var newStatus = lesson.is_published ? 0 : 1;
    courseService.adminUpdateLesson(lesson.id, { is_published: newStatus })
      .then(function() {
        lesson.is_published = newStatus;
        notifyService.success(newStatus ? 'පාඩම Publish කරන ලදි.' : 'පාඩම Unpublish කරන ලදි.');
      })
      .catch(function() {
        notifyService.error('තත්වය වෙනස් කිරීමට නොහැකි විය.');
      });
  };

  $scope.toggleSample = function(lesson) {
    var newStatus = lesson.is_sample ? 0 : 1;
    courseService.adminUpdateLesson(lesson.id, { is_sample: newStatus })
      .then(function() {
        lesson.is_sample = newStatus;
        notifyService.success(newStatus ? 'පාඩම Free Sample ලෙස ප්‍රසිද්ධ කරන ලදි.' : 'පාඩම Full Course Only ලෙස සකසන ලදි.');
      })
      .catch(function() {
        notifyService.error('Sample තත්වය වෙනස් කිරීමට නොහැකි විය.');
      });
  };

  $scope.deleteLesson = function(lesson) {
    if (confirm('මෙම පාඩම (' + lesson.title + ') ඉවත් කිරීමට ඔබට සහතිකද?')) {
      courseService.adminDeleteLesson(lesson.id)
        .then(function(res) {
          notifyService.success(res.data.message || 'පාඩම සාර්ථකව ඉවත් කරන ලදි.');
          $scope.loadLessons();
        })
        .catch(function(err) {
          notifyService.error('පාඩම ඉවත් කිරීමට නොහැකි විය.');
        });
    }
  };

  $scope.init();
}]);
