/**
 * Student Authentication Controller (Registration & Login via Phone + OTP)
 */

app.controller('StudentAuthController', ['$scope', '$location', '$interval', '$rootScope', 'authService', 'notifyService', 
function($scope, $location, $interval, $rootScope, authService, notifyService) {
  
  $scope.isRegister = $location.path().indexOf('register') !== -1;
  $scope.step = 1; // 1: Enter details, 2: Enter OTP
  
  $scope.formData = {
    name: '',
    phone: ''
  };

  $scope.otpDigits = ['', '', '', '', '', ''];
  $scope.loading = false;
  $scope.resendTimer = 0;
  $scope.otpExpireTimer = 0;
  $scope.otpExpired = false;
  $scope.otpInvalidated = false;
  $scope.errorMessage = '';
  var timerInterval = null;

  // Cleanup timer on leave
  $scope.$on('$destroy', function() {
    if (timerInterval) {
      $interval.cancel(timerInterval);
    }
  });

  function startCountdown(cooldownSecs, expireSecs) {
    var cooldown = (typeof cooldownSecs === 'number') ? cooldownSecs : 60;
    var expire = (typeof expireSecs === 'number') ? expireSecs : 60;

    $scope.resendTimer = cooldown;
    $scope.otpExpireTimer = expire;
    $scope.otpExpired = false;
    $scope.otpInvalidated = false;

    if (timerInterval) $interval.cancel(timerInterval);
    timerInterval = $interval(function() {
      if ($scope.resendTimer > 0) {
        $scope.resendTimer--;
      }
      if ($scope.otpExpireTimer > 0) {
        $scope.otpExpireTimer--;
        if ($scope.otpExpireTimer <= 0) {
          $scope.otpExpired = true;
          if (!$scope.errorMessage) {
            $scope.errorMessage = 'OTP එකෙහි වලංගු කාලය (තත්පර 60) ඉකුත් වී ඇත. කරුණාකර නව OTP එකක් ලබාගන්න (OTP expired).';
          }
        }
      }
      if ($scope.resendTimer <= 0 && $scope.otpExpireTimer <= 0) {
        $interval.cancel(timerInterval);
        timerInterval = null;
      }
    }, 1000);
  }

  // Auto-focus next input in OTP boxes
  $scope.onOtpInput = function(index, event) {
    var val = $scope.otpDigits[index];
    if (val && val.length === 1 && index < 5) {
      var nextElem = document.getElementById('otp-box-' + (index + 1));
      if (nextElem) nextElem.focus();
    }
  };

  $scope.onOtpKeyDown = function(index, event) {
    if (event.keyCode === 8 && !$scope.otpDigits[index] && index > 0) { // Backspace
      var prevElem = document.getElementById('otp-box-' + (index - 1));
      if (prevElem) prevElem.focus();
    }
  };

  function getCombinedOtp() {
    return $scope.otpDigits.join('');
  }

  // 1. Submit Details to get OTP
  $scope.submitDetails = function() {
    $scope.loading = true;
    $scope.errorMessage = '';

    if ($scope.isRegister) {
      authService.studentRequestRegisterOTP($scope.formData.name, $scope.formData.phone)
        .then(function(res) {
          notifyService.success(res.data.message || 'OTP අංකය ඔබගේ දුරකථනයට යවන ලදි.');
          $scope.step = 2;
          $scope.errorMessage = '';
          var cd = res.data.data ? res.data.data.cooldownSeconds : 60;
          var exp = res.data.data ? res.data.data.expiresInSeconds : 60;
          startCountdown(cd, exp);
          setTimeout(function() {
            var firstBox = document.getElementById('otp-box-0');
            if (firstBox) firstBox.focus();
          }, 100);
        })
        .catch(function(err) {
          var msg = (err.data && err.data.message) ? err.data.message : 'OTP යැවීමට නොහැකි විය. කරුණාකර තොරතුරු නැවත පරීක්ෂා කරන්න.';
          notifyService.error(msg);
          $scope.errorMessage = msg;
        })
        .finally(function() {
          $scope.loading = false;
        });
    } else {
      authService.studentRequestLoginOTP($scope.formData.phone)
        .then(function(res) {
          notifyService.success(res.data.message || 'OTP අංකය සාර්ථකව යවන ලදි.');
          $scope.step = 2;
          $scope.errorMessage = '';
          var cd = res.data.data ? res.data.data.cooldownSeconds : 60;
          var exp = res.data.data ? res.data.data.expiresInSeconds : 60;
          startCountdown(cd, exp);
          setTimeout(function() {
            var firstBox = document.getElementById('otp-box-0');
            if (firstBox) firstBox.focus();
          }, 100);
        })
        .catch(function(err) {
          var msg = (err.data && err.data.message) ? err.data.message : 'Login OTP ලබා ගැනීමට නොහැකි විය.';
          notifyService.error(msg);
          $scope.errorMessage = msg;
        })
        .finally(function() {
          $scope.loading = false;
        });
    }
  };

  // 2. Submit OTP to Verify
  $scope.verifyOTP = function() {
    if ($scope.otpInvalidated) {
      notifyService.error('මෙම OTP එක අවලංගු වී ඇත. කරුණාකර Cooldown කාලයෙන් පසු නව OTP එකක් ලබාගන්න.');
      return;
    }

    if ($scope.otpExpired || $scope.otpExpireTimer <= 0) {
      $scope.otpExpired = true;
      notifyService.error('OTP එකෙහි වලංගු කාලය (තත්පර 60) ඉකුත් වී ඇත. කරුණාකර නව OTP එකක් ලබාගන්න.');
      return;
    }

    var otp = getCombinedOtp();
    if (otp.length !== 6) {
      notifyService.error('කරුණාකර ඉලක්කම් 6 කින් යුත් OTP එක සම්පූර්ණයෙන් ඇතුළත් කරන්න.');
      return;
    }

    $scope.loading = true;
    $scope.errorMessage = '';

    if ($scope.isRegister) {
      authService.studentVerifyRegisterOTP($scope.formData.name, $scope.formData.phone, otp)
        .then(function(res) {
          var data = res.data.data;
          authService.setSession(data.token, data.user);
          $rootScope.currentUser = data.user;
          notifyService.success(res.data.message || 'ගිණුම සාර්ථකව ලියාපදිංචි විය!');
          $location.path('/student/dashboard');
        })
        .catch(function(err) {
          var msg = (err.data && err.data.message) ? err.data.message : 'OTP සත්‍යාපනය අසාර්ථක විය.';
          notifyService.error(msg);
          $scope.errorMessage = msg;
          // Single-attempt rule: Invalidate OTP immediately and clear inputs
          $scope.otpInvalidated = true;
          $scope.otpDigits = ['', '', '', '', '', ''];
        })
        .finally(function() {
          $scope.loading = false;
        });
    } else {
      authService.studentVerifyLoginOTP($scope.formData.phone, otp)
        .then(function(res) {
          var data = res.data.data;
          authService.setSession(data.token, data.user);
          $rootScope.currentUser = data.user;
          notifyService.success(res.data.message || 'සාර්ථකව Login විය!');
          $location.path('/student/dashboard');
        })
        .catch(function(err) {
          var msg = (err.data && err.data.message) ? err.data.message : 'OTP සත්‍යාපනය අසාර්ථක විය.';
          notifyService.error(msg);
          $scope.errorMessage = msg;
          // Single-attempt rule: Invalidate OTP immediately and clear inputs
          $scope.otpInvalidated = true;
          $scope.otpDigits = ['', '', '', '', '', ''];
        })
        .finally(function() {
          $scope.loading = false;
        });
    }
  };

  // 3. Resend OTP
  $scope.resendOTP = function() {
    if ($scope.resendTimer > 0) return;

    $scope.loading = true;
    $scope.errorMessage = '';
    var purpose = $scope.isRegister ? 'registration' : 'login';

    authService.resendOTP($scope.formData.phone, purpose)
      .then(function(res) {
        notifyService.success(res.data.message || 'නව OTP එකක් සාර්ථකව යවන ලදි.');
        $scope.otpDigits = ['', '', '', '', '', ''];
        $scope.errorMessage = '';
        var cd = res.data.data ? res.data.data.cooldownSeconds : 60;
        var exp = res.data.data ? res.data.data.expiresInSeconds : 60;
        startCountdown(cd, exp);
        setTimeout(function() {
          var firstBox = document.getElementById('otp-box-0');
          if (firstBox) firstBox.focus();
        }, 100);
      })
      .catch(function(err) {
        var msg = (err.data && err.data.message) ? err.data.message : 'OTP නැවත යැවීමට නොහැකි විය.';
        notifyService.error(msg);
        $scope.errorMessage = msg;
      })
      .finally(function() {
        $scope.loading = false;
      });
  };

  // Back to step 1
  $scope.backToStep1 = function() {
    $scope.step = 1;
    $scope.otpDigits = ['', '', '', '', '', ''];
    $scope.otpInvalidated = false;
    $scope.otpExpired = false;
    $scope.errorMessage = '';
    if (timerInterval) {
      $interval.cancel(timerInterval);
      timerInterval = null;
    }
  };
}]);
