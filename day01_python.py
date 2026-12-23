# # # Print your name + age using variables
# # # List of 5 subjects, print each with loop
# # # Dict: name, college, branch — print each key/value


# # name = "thejus"
# # age = 23
# # print(f"{name} {age}")


# # sub = ("hindi","english","maths","science","information")
# # for i in sub:
# #     print(i)

# # a = {"name":"thejus","college":"vjec","branch":"ads"}
# # print(f"{a['name']} {a['college']} {a['branch']}")



# def add(a,b):
#     add=a+b
#     print(add)

# add(5,3)


# def is_even(n):
#     if n%2==0:
#         return True
#     else:
#         return False
    
# print(is_even(6))


# a = "thejus"
# count = 0
# for i  in a:
#     if i in "aeiou":
#         count= count+1
# print(count)


# nums=[4,9,2,15,7]
# big=nums[0]
# for i in nums:
#    if i > big:
#         big =i
# print(big)


# a="python"
# s=""
# for i in a[::-1]:
#     s=i+s
# print(s)


# dict = {
#     "shopping":1400,
#     "washing":1200,
#     "cosmetics":200
# }
# print(sum(dict.values()))

def mark(marks):
    avg = sum(marks) / len(marks)
    if avg >= 90:
        grade = "A"
    elif avg >= 80:
        grade = "B"
    else:
        grade = "C"
    return avg, grade

print(mark([90, 85, 95]))